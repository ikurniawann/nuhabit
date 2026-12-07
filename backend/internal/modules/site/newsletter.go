package site

import (
	"context"
	"crypto/rand"
	"encoding/csv"
	"encoding/hex"
	"encoding/json"
	"math"
	"net/http"
	"regexp"
	"strconv"
	"strings"
	"time"

	"nuhabit/backend/internal/platform/auth"
	"nuhabit/backend/internal/platform/database"
	"nuhabit/backend/internal/platform/httpx"
	"nuhabit/backend/internal/platform/iam"
	"nuhabit/backend/internal/platform/module"
	"nuhabit/backend/internal/platform/ratelimit"
	"nuhabit/backend/internal/platform/validate"
)

// Newsletter: the sign-up list behind the footer form ("Good Habit Starts
// With You"). Visitors subscribe and unsubscribe on the public site; staff
// search, export, unsubscribe and delete on Situs → Newsletter. Nothing here
// sends email: the list feeds whichever sender staff choose later, and each
// row's unsubscribe token is ready for the link those emails need.

// Subscriber statuses.
const (
	SubscriberActive       = "subscribed"
	SubscriberUnsubscribed = "unsubscribed"
)

// SubscriberStatuses are the values of site.newsletter_subscribers.status.
var SubscriberStatuses = []string{SubscriberActive, SubscriberUnsubscribed}

// Subscriber is one row as staff see it; the unsubscribe token stays out.
type Subscriber struct {
	ID             string        `json:"id"`
	Email          string        `json:"email"`
	Status         string        `json:"status"`
	Source         *string       `json:"source"`
	Referrer       *string       `json:"referrer"`
	UTMSource      *string       `json:"utm_source"`
	UTMMedium      *string       `json:"utm_medium"`
	UTMCampaign    *string       `json:"utm_campaign"`
	ConsentAt      httpx.JSTime  `json:"consent_at"`
	UnsubscribedAt *httpx.JSTime `json:"unsubscribed_at"`
	CreatedAt      httpx.JSTime  `json:"created_at"`
}

// SubscriberPage is one page of the staff list plus the totals per status.
type SubscriberPage struct {
	Items  []Subscriber   `json:"items"`
	Total  int            `json:"total"`
	Page   int            `json:"page"`
	Limit  int            `json:"limit"`
	Counts map[string]int `json:"counts"`
}

// SubscriberFilter narrows the staff list and the export.
type SubscriberFilter struct {
	Query  string
	Status string
	Page   int
	Limit  int
}

// Signup is a validated public sign-up.
type Signup struct {
	Email       string
	Source      *string
	Referrer    *string
	UTMSource   *string
	UTMMedium   *string
	UTMCampaign *string
	IP          string
}

// Outcomes of a sign-up.
const (
	SignupNew     = "subscribed"
	SignupAgain   = "resubscribed"
	SignupAlready = "already_subscribed"
)

const (
	emailMax         = 254
	subscriberLimit  = 50
	subscriberMax    = 200
	exportMax        = 50000
	signupMinSeconds = 3
)

var (
	emailPattern = regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]+$`)
	tokenPattern = regexp.MustCompile(`^[0-9a-f]{64}$`)
)

// NormalizeEmail trims and lower-cases an address; ok is false when it is
// not an address.
func NormalizeEmail(s string) (string, bool) {
	e := strings.ToLower(strings.TrimSpace(s))
	return e, e != "" && len(e) <= emailMax && emailPattern.MatchString(e)
}

// LikelyBot is the public forms' bot check: a filled honeypot, or a form
// timestamp in the future, over a day old or under 3 seconds old.
func LikelyBot(body map[string]any, now time.Time) bool {
	if trap, ok := body["website_url"].(string); ok && strings.TrimSpace(trap) != "" {
		return true
	}
	var started float64
	switch v := body["form_started_at"].(type) {
	case json.Number:
		started, _ = v.Float64()
	case float64:
		started = v
	}
	if math.IsNaN(started) || math.IsInf(started, 0) || started <= 0 {
		return false
	}
	elapsed := (float64(now.UnixMilli()) - started) / 1000
	return elapsed < signupMinSeconds || elapsed > 24*3600
}

// CSVCell keeps a spreadsheet from running a cell as a formula.
func CSVCell(s string) string {
	if s != "" && strings.ContainsRune("=+-@\t\r", rune(s[0])) {
		return "'" + s
	}
	return s
}

func newToken() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

/* ── store ───────────────────────────────────────────────────────────── */

type newsletter struct {
	db      database.DB
	limiter *ratelimit.Limiter
	auth    *auth.Service
	now     func() time.Time
}

const subscriberColumns = `id::text, email, status, source, referrer, utm_source, utm_medium, utm_campaign, consent_at, unsubscribed_at, created_at`

func scanSubscriber(row interface{ Scan(...any) error }) (Subscriber, error) {
	var s Subscriber
	var consent, created time.Time
	var unsub *time.Time
	err := row.Scan(&s.ID, &s.Email, &s.Status, &s.Source, &s.Referrer, &s.UTMSource, &s.UTMMedium, &s.UTMCampaign, &consent, &unsub, &created)
	s.ConsentAt, s.CreatedAt, s.UnsubscribedAt = httpx.JSTime(consent), httpx.JSTime(created), httpx.NewJSTime(unsub)
	return s, err
}

// Subscribe adds the address, or subscribes it again after an unsubscribe.
// An address already on the list is left as it is.
func (n *newsletter) Subscribe(ctx context.Context, in Signup) (string, error) {
	token, err := newToken()
	if err != nil {
		return "", err
	}
	var inserted bool
	err = n.db.QueryRow(ctx, `
		INSERT INTO site.newsletter_subscribers
		  (email, status, source, referrer, utm_source, utm_medium, utm_campaign, consent_at, consent_ip, unsubscribe_token, created_at, updated_at)
		VALUES ($1, 'subscribed', $2, $3, $4, $5, $6, $7, $8, $9, $7, $7)
		ON CONFLICT (email) DO UPDATE SET
		  status = 'subscribed', unsubscribed_at = NULL,
		  source = EXCLUDED.source, referrer = EXCLUDED.referrer,
		  utm_source = EXCLUDED.utm_source, utm_medium = EXCLUDED.utm_medium, utm_campaign = EXCLUDED.utm_campaign,
		  consent_at = EXCLUDED.consent_at, consent_ip = EXCLUDED.consent_ip, updated_at = EXCLUDED.updated_at
		WHERE site.newsletter_subscribers.status = 'unsubscribed'
		RETURNING (xmax = 0)`,
		in.Email, in.Source, in.Referrer, in.UTMSource, in.UTMMedium, in.UTMCampaign, n.now(), in.IP, token,
	).Scan(&inserted)
	switch {
	case database.IsNoRows(err):
		return SignupAlready, nil
	case err != nil:
		return "", err
	case inserted:
		return SignupNew, nil
	default:
		return SignupAgain, nil
	}
}

// Unsubscribe marks the token's row unsubscribed; false when no row has
// the token. Unsubscribing twice keeps the first time.
func (n *newsletter) Unsubscribe(ctx context.Context, token string) (bool, error) {
	tag, err := n.db.Exec(ctx, `UPDATE site.newsletter_subscribers
		SET status = 'unsubscribed', unsubscribed_at = COALESCE(unsubscribed_at, $2), updated_at = $2
		WHERE unsubscribe_token = $1`, token, n.now())
	return tag.RowsAffected() > 0, err
}

func (f SubscriberFilter) where() (string, []any) {
	where, args := []string{"true"}, []any{}
	if f.Status != "" {
		args = append(args, f.Status)
		where = append(where, "status = $"+strconv.Itoa(len(args)))
	}
	if q := strings.TrimSpace(f.Query); q != "" {
		args = append(args, "%"+strings.NewReplacer(`\`, `\\`, "%", `\%`, "_", `\_`).Replace(strings.ToLower(q))+"%")
		where = append(where, "email LIKE $"+strconv.Itoa(len(args)))
	}
	return strings.Join(where, " AND "), args
}

func (n *newsletter) list(ctx context.Context, f SubscriberFilter, limit, offset int) ([]Subscriber, error) {
	where, args := f.where()
	args = append(args, limit, offset)
	rows, err := n.db.Query(ctx, `SELECT `+subscriberColumns+` FROM site.newsletter_subscribers WHERE `+where+
		` ORDER BY consent_at DESC, id LIMIT $`+strconv.Itoa(len(args)-1)+` OFFSET $`+strconv.Itoa(len(args)), args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Subscriber{}
	for rows.Next() {
		s, err := scanSubscriber(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, s)
	}
	return out, rows.Err()
}

func (n *newsletter) counts(ctx context.Context) (map[string]int, error) {
	out := map[string]int{SubscriberActive: 0, SubscriberUnsubscribed: 0}
	rows, err := n.db.Query(ctx, `SELECT status, count(*) FROM site.newsletter_subscribers GROUP BY status`)
	if err != nil {
		return out, err
	}
	defer rows.Close()
	for rows.Next() {
		var status string
		var count int
		if err := rows.Scan(&status, &count); err != nil {
			return out, err
		}
		out[status] = count
	}
	return out, rows.Err()
}

// Page is one page of the staff list, newest consent first.
func (n *newsletter) Page(ctx context.Context, f SubscriberFilter) (SubscriberPage, error) {
	out := SubscriberPage{Page: f.Page, Limit: f.Limit}
	where, args := f.where()
	if err := n.db.QueryRow(ctx, `SELECT count(*) FROM site.newsletter_subscribers WHERE `+where, args...).Scan(&out.Total); err != nil {
		return out, err
	}
	var err error
	if out.Counts, err = n.counts(ctx); err != nil {
		return out, err
	}
	out.Items, err = n.list(ctx, f, f.Limit, (f.Page-1)*f.Limit)
	return out, err
}

// SetStatus changes one row's status; nil when the id is unknown.
func (n *newsletter) SetStatus(ctx context.Context, id, status string) (*Subscriber, error) {
	s, err := scanSubscriber(n.db.QueryRow(ctx, `UPDATE site.newsletter_subscribers SET status = $2::text,
		unsubscribed_at = CASE WHEN $2::text = 'unsubscribed' THEN COALESCE(unsubscribed_at, $3) ELSE NULL END,
		consent_at = CASE WHEN $2::text = 'subscribed' AND status = 'unsubscribed' THEN $3 ELSE consent_at END,
		updated_at = $3
		WHERE id = $1 RETURNING `+subscriberColumns, id, status, n.now()))
	if database.IsNoRows(err) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &s, nil
}

// Delete removes one row for good (a data deletion request); false when
// the id is unknown.
func (n *newsletter) Delete(ctx context.Context, id string) (bool, error) {
	tag, err := n.db.Exec(ctx, `DELETE FROM site.newsletter_subscribers WHERE id = $1`, id)
	return tag.RowsAffected() > 0, err
}

/* ── HTTP ────────────────────────────────────────────────────────────── */

func (n *newsletter) routes() []module.Route {
	menu := iam.SiteNewsletter
	staff := func(pattern, action string, fn auth.StaffFunc) module.Route {
		return module.Route{Pattern: pattern, Handler: auth.Staff(n.auth, fn, iam.Can(action, menu))}
	}
	return []module.Route{
		{Pattern: "POST " + publicPrefix + "/newsletter", Handler: httpx.Handle(n.subscribe)},
		{Pattern: "POST " + publicPrefix + "/newsletter/unsubscribe", Handler: httpx.Handle(n.unsubscribe)},
		staff("GET "+staffPrefix+"/newsletter", "read", n.page),
		staff("GET "+staffPrefix+"/newsletter/export", "read", n.export),
		staff("PATCH "+staffPrefix+"/newsletter/{id}", "update", n.patch),
		staff("DELETE "+staffPrefix+"/newsletter/{id}", "delete", n.remove),
	}
}

func clientIP(h http.Header) string {
	if ip := strings.TrimSpace(h.Get("cf-connecting-ip")); ip != "" {
		return ip
	}
	if first := strings.TrimSpace(strings.Split(h.Get("x-forwarded-for"), ",")[0]); first != "" {
		return first
	}
	if ip := strings.TrimSpace(h.Get("x-real-ip")); ip != "" {
		return ip
	}
	return "unknown"
}

func (n *newsletter) limit(r *http.Request, bucket string, max int, window time.Duration) error {
	allowed, _, err := n.limiter.Sliding(r.Context(), bucket+":"+clientIP(r.Header), max, window, n.now())
	if err != nil {
		return err
	}
	if !allowed {
		return httpx.TooManyRequests("Too many attempts. Try again in a few minutes.")
	}
	return nil
}

// optional reads a trimmed string of at most max characters, nil when empty
// or not a string.
func optional(body map[string]any, key string, max int) *string {
	s, ok := body[key].(string)
	if !ok {
		return nil
	}
	s = strings.TrimSpace(s)
	if s == "" {
		return nil
	}
	if r := []rune(s); len(r) > max {
		s = string(r[:max])
	}
	return &s
}

type signupAnswer struct {
	Status string `json:"status"`
}

func (n *newsletter) subscribe(w http.ResponseWriter, r *http.Request) error {
	if err := n.limit(r, "site-newsletter", 5, 10*time.Minute); err != nil {
		return err
	}
	raw, present := validate.ReadBody(r)
	body, isObject := raw.(map[string]any)
	if !present || !isObject {
		return httpx.BadRequest("The request body could not be read")
	}
	// A bot gets the success answer so it learns nothing.
	if LikelyBot(body, n.now()) {
		return ok(w, signupAnswer{Status: SignupNew})
	}
	email, valid := "", false
	if s, isString := body["email"].(string); isString {
		email, valid = NormalizeEmail(s)
	}
	if !valid {
		return httpx.BadRequest("Enter a valid email address.")
	}
	status, err := n.Subscribe(r.Context(), Signup{
		Email:       email,
		Source:      optional(body, "landing_page", 500),
		Referrer:    optional(body, "referrer", 500),
		UTMSource:   optional(body, "utm_source", 100),
		UTMMedium:   optional(body, "utm_medium", 100),
		UTMCampaign: optional(body, "utm_campaign", 100),
		IP:          clientIP(r.Header),
	})
	if err != nil {
		return err
	}
	return ok(w, signupAnswer{Status: status})
}

func (n *newsletter) unsubscribe(w http.ResponseWriter, r *http.Request) error {
	if err := n.limit(r, "site-newsletter-unsub", 10, 10*time.Minute); err != nil {
		return err
	}
	raw, _ := validate.ReadBody(r)
	body, _ := raw.(map[string]any)
	token, _ := body["token"].(string)
	if !tokenPattern.MatchString(token) {
		return httpx.NotFound("This link is not valid.")
	}
	found, err := n.Unsubscribe(r.Context(), token)
	if err != nil {
		return err
	}
	if !found {
		return httpx.NotFound("This link is not valid.")
	}
	return ok(w, map[string]string{"status": SubscriberUnsubscribed})
}

// FilterOf reads q, status, page and limit from the query string.
func FilterOf(r *http.Request) (SubscriberFilter, error) {
	q := r.URL.Query()
	f := SubscriberFilter{Query: q.Get("q"), Status: q.Get("status"), Page: 1, Limit: subscriberLimit}
	if len([]rune(f.Query)) > 200 {
		return f, httpx.BadRequest("Pencarian terlalu panjang")
	}
	if f.Status != "" && f.Status != SubscriberActive && f.Status != SubscriberUnsubscribed {
		return f, httpx.BadRequest("Status tidak valid")
	}
	if v := q.Get("page"); v != "" {
		p, err := strconv.Atoi(v)
		if err != nil || p < 1 || p > 100000 {
			return f, httpx.BadRequest("Halaman tidak valid")
		}
		f.Page = p
	}
	if v := q.Get("limit"); v != "" {
		l, err := strconv.Atoi(v)
		if err != nil || l < 1 || l > subscriberMax {
			return f, httpx.BadRequest("Limit tidak valid")
		}
		f.Limit = l
	}
	return f, nil
}

func (n *newsletter) page(w http.ResponseWriter, r *http.Request, _ *auth.User) error {
	f, err := FilterOf(r)
	if err != nil {
		return err
	}
	out, err := n.Page(r.Context(), f)
	if err != nil {
		return err
	}
	return ok(w, out)
}

// export answers the filtered list as CSV, with a BOM so Excel reads UTF-8.
func (n *newsletter) export(w http.ResponseWriter, r *http.Request, _ *auth.User) error {
	f, err := FilterOf(r)
	if err != nil {
		return err
	}
	list, err := n.list(r.Context(), f, exportMax, 0)
	if err != nil {
		return err
	}
	loc, err := time.LoadLocation("Asia/Jakarta")
	if err != nil {
		loc = time.UTC
	}
	stamp := func(t time.Time) string { return t.In(loc).Format("2006-01-02 15:04") }
	str := func(s *string) string {
		if s == nil {
			return ""
		}
		return CSVCell(*s)
	}
	w.Header().Set("Content-Type", "text/csv; charset=utf-8")
	w.Header().Set("Content-Disposition", `attachment; filename="newsletter-`+n.now().In(loc).Format("2006-01-02")+`.csv"`)
	w.Header().Set("Cache-Control", "no-store")
	if _, err := w.Write([]byte("\xef\xbb\xbf")); err != nil {
		return err
	}
	cw := csv.NewWriter(w)
	_ = cw.Write([]string{"email", "status", "consent_at", "unsubscribed_at", "source", "referrer", "utm_source", "utm_medium", "utm_campaign"})
	for _, s := range list {
		unsub := ""
		if s.UnsubscribedAt != nil {
			unsub = stamp(time.Time(*s.UnsubscribedAt))
		}
		_ = cw.Write([]string{CSVCell(s.Email), s.Status, stamp(time.Time(s.ConsentAt)), unsub, str(s.Source), str(s.Referrer), str(s.UTMSource), str(s.UTMMedium), str(s.UTMCampaign)})
	}
	cw.Flush()
	return cw.Error()
}

func (n *newsletter) patch(w http.ResponseWriter, r *http.Request, _ *auth.User) error {
	id, err := pathID(r)
	if err != nil {
		return err
	}
	f := validate.New(validate.ReadBody(r))
	status := f.Enum("status", validate.Rule{}, SubscriberStatuses)
	if err := f.ErrAtPath("Data tidak valid"); err != nil {
		return err
	}
	s, err := n.SetStatus(r.Context(), id, *status)
	if err != nil {
		return err
	}
	if s == nil {
		return httpx.NotFound("Pelanggan tidak ditemukan")
	}
	return ok(w, s)
}

func (n *newsletter) remove(w http.ResponseWriter, r *http.Request, _ *auth.User) error {
	id, err := pathID(r)
	if err != nil {
		return err
	}
	found, err := n.Delete(r.Context(), id)
	if err != nil {
		return err
	}
	if !found {
		return httpx.NotFound("Pelanggan tidak ditemukan")
	}
	return ok(w, map[string]string{"id": id})
}
