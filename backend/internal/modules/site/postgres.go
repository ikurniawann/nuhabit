package site

import (
	"context"
	"encoding/json"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"

	"nuhabit/backend/internal/platform/database"
	"nuhabit/backend/internal/platform/httpx"
)

// Postgres is the Repository on the site schema.
type Postgres struct{ db database.DB }

var _ Repository = Postgres{}

/* ── content ─────────────────────────────────────────────────────────── */

// Content is the stored value of key, nil when staff never saved it.
func (p Postgres) Content(ctx context.Context, key string) (map[string]any, error) {
	var raw []byte
	err := p.db.QueryRow(ctx, `SELECT value FROM site.content WHERE key = $1`, key).Scan(&raw)
	if database.IsNoRows(err) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	var value map[string]any
	return value, json.Unmarshal(raw, &value)
}

// PutContent upserts the value of key.
func (p Postgres) PutContent(ctx context.Context, key string, value map[string]any, userID string, at time.Time) error {
	raw, err := json.Marshal(value)
	if err != nil {
		return err
	}
	_, err = p.db.Exec(ctx, `INSERT INTO site.content (key, value, updated_at, updated_by) VALUES ($1, $2, $3, $4)
		ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = EXCLUDED.updated_at, updated_by = EXCLUDED.updated_by`,
		key, raw, at, userID)
	return err
}

/* ── articles ────────────────────────────────────────────────────────── */

const articleColumns = `id::text, slug, title, category, excerpt, cover_image_url, body_md, status, published_at, created_at, updated_at,
	audience, member_category, pinned, branch_ids::text[], seo_title, seo_description, og_image_url, noindex`

func scanArticle(row pgx.Row) (*Article, error) {
	var a Article
	var published *time.Time
	var created, updated time.Time
	if err := row.Scan(&a.ID, &a.Slug, &a.Title, &a.Category, &a.Excerpt, &a.CoverImage, &a.BodyMD, &a.Status,
		&published, &created, &updated, &a.Audience, &a.MemberCategory, &a.Pinned, &a.BranchIDs,
		&a.SEOTitle, &a.SEODescription, &a.OGImage, &a.NoIndex); err != nil {
		return nil, err
	}
	a.PublishedAt = httpx.NewJSTime(published)
	a.CreatedAt, a.UpdatedAt = httpx.JSTime(created), httpx.JSTime(updated)
	return &a, nil
}

func one[T any](scan func(pgx.Row) (*T, error), row pgx.Row) (*T, error) {
	v, err := scan(row)
	if database.IsNoRows(err) {
		return nil, nil
	}
	return v, err
}

func many[T any](ctx context.Context, q database.Querier, scan func(pgx.Row) (*T, error), sql string, args ...any) ([]T, error) {
	rows, err := q.Query(ctx, sql, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []T{}
	for rows.Next() {
		v, err := scan(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, *v)
	}
	return out, rows.Err()
}

// Articles lists articles newest first (by publish date, then creation);
// the member feed puts pinned articles first.
func (p Postgres) Articles(ctx context.Context, f ArticleFilter) ([]Article, error) {
	where := []string{"true"}
	var args []any
	arg := func(v any) string {
		args = append(args, v)
		return "$" + strconv.Itoa(len(args))
	}
	if f.Category != "" {
		where = append(where, "category = "+arg(f.Category))
	}
	if f.PublishedOnly {
		where = append(where, "status = 'published' AND published_at <= "+arg(f.Now))
	}
	order := ""
	switch f.Audience {
	case AudienceSite:
		where = append(where, "audience <> 'members'")
	case AudienceMembers:
		where = append(where, "audience <> 'site'")
		order = "pinned DESC, "
	}
	if f.MemberCategory != "" {
		where = append(where, "member_category = "+arg(f.MemberCategory))
	}
	if f.MemberBranches != nil {
		where = append(where, "(branch_ids = '{}' OR branch_ids && "+arg(f.MemberBranches)+"::uuid[])")
	}
	limit := ""
	if f.Limit > 0 {
		limit = " LIMIT " + arg(f.Limit)
	}
	return many(ctx, p.db, scanArticle, `SELECT `+articleColumns+` FROM site.articles WHERE `+strings.Join(where, " AND ")+
		` ORDER BY `+order+`coalesce(published_at, created_at) DESC, created_at DESC`+limit, args...)
}

// ArticleByID reads one article, nil when none.
func (p Postgres) ArticleByID(ctx context.Context, id string) (*Article, error) {
	return one(scanArticle, p.db.QueryRow(ctx, `SELECT `+articleColumns+` FROM site.articles WHERE id = $1`, id))
}

// ArticleBySlug reads one article by slug, published and live on the
// public site only when asked.
func (p Postgres) ArticleBySlug(ctx context.Context, slug string, publishedOnly bool, now time.Time) (*Article, error) {
	return one(scanArticle, p.db.QueryRow(ctx, `SELECT `+articleColumns+` FROM site.articles
		WHERE slug = $1 AND ($2 = false OR (status = 'published' AND published_at <= $3 AND audience <> 'members'))`, slug, publishedOnly, now))
}

// MemberArticle reads one published article the member app shows to a
// member of branches; nil when there is none.
func (p Postgres) MemberArticle(ctx context.Context, id string, branches []string, now time.Time) (*Article, error) {
	return one(scanArticle, p.db.QueryRow(ctx, `SELECT `+articleColumns+` FROM site.articles
		WHERE id = $1 AND status = 'published' AND published_at <= $2 AND audience <> 'site'
		  AND (branch_ids = '{}' OR branch_ids && $3::uuid[])`, id, now, branches))
}

// write runs a statement that may hit the slug index inside a savepoint,
// so a duplicate answers ErrSlugTaken without aborting the caller's
// transaction, and maps no rows to nil.
func write[T any](ctx context.Context, db database.DB, scan func(pgx.Row) (*T, error), sql string, args ...any) (*T, error) {
	var out *T
	err := database.WithTx(ctx, db, func(tx pgx.Tx) error {
		v, err := scan(tx.QueryRow(ctx, sql, args...))
		out = v
		return err
	})
	switch {
	case database.IsUniqueViolation(err):
		return nil, ErrSlugTaken
	case database.IsNoRows(err):
		return nil, nil
	}
	return out, err
}

// InsertArticle writes a new article; ErrSlugTaken on a duplicate slug.
func (p Postgres) InsertArticle(ctx context.Context, in ArticleInput, userID string, at time.Time) (*Article, error) {
	audience := in.Audience
	if audience == "" {
		audience = AudienceSite
	}
	branches := in.BranchIDs
	if branches == nil {
		branches = []string{}
	}
	return write(ctx, p.db, scanArticle, `INSERT INTO site.articles
		(slug, title, category, excerpt, cover_image_url, body_md, status, published_at, created_by, created_at, updated_at,
		 audience, member_category, pinned, branch_ids, seo_title, seo_description, og_image_url, noindex)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10, $11, $12, $13, $14::uuid[], $15, $16, $17, $18) RETURNING `+articleColumns,
		in.Slug, in.Title, in.Category, in.Excerpt, in.CoverImage, in.BodyMD, in.Status, in.PublishedAt, userID, at,
		audience, in.MemberCategory, in.Pinned, branches, in.SEOTitle, in.SEODescription, in.OGImage, in.NoIndex)
}

// setList builds a SET clause from the patch fields that are set.
type setList struct {
	sets []string
	args []any
}

func (s *setList) add(col string, v any) {
	s.args = append(s.args, v)
	s.sets = append(s.sets, col+" = $"+strconv.Itoa(len(s.args)))
}

// UpdateArticle applies the set fields; nil when the article does not exist.
func (p Postgres) UpdateArticle(ctx context.Context, id string, in ArticlePatch, at time.Time) (*Article, error) {
	var s setList
	if in.Slug != nil {
		s.add("slug", *in.Slug)
	}
	if in.Title != nil {
		s.add("title", *in.Title)
	}
	if in.Category != nil {
		s.add("category", *in.Category)
	}
	if in.Excerpt != nil {
		s.add("excerpt", *in.Excerpt)
	}
	if in.CoverImage != nil {
		s.add("cover_image_url", *in.CoverImage)
	}
	if in.BodyMD != nil {
		s.add("body_md", *in.BodyMD)
	}
	if in.Status != nil {
		s.add("status", *in.Status)
	}
	if in.PublishedAt != nil {
		s.add("published_at", *in.PublishedAt)
	}
	if in.Audience != nil {
		s.add("audience", *in.Audience)
	}
	if in.MemberCategory != nil {
		s.add("member_category", *in.MemberCategory)
	}
	if in.Pinned != nil {
		s.add("pinned", *in.Pinned)
	}
	if in.BranchIDs != nil {
		s.args = append(s.args, *in.BranchIDs)
		s.sets = append(s.sets, "branch_ids = $"+strconv.Itoa(len(s.args))+"::uuid[]")
	}
	if in.SEOTitle != nil {
		s.add("seo_title", *in.SEOTitle)
	}
	if in.SEODescription != nil {
		s.add("seo_description", *in.SEODescription)
	}
	if in.OGImage != nil {
		s.add("og_image_url", *in.OGImage)
	}
	if in.NoIndex != nil {
		s.add("noindex", *in.NoIndex)
	}
	s.add("updated_at", at)
	s.args = append(s.args, id)
	return write(ctx, p.db, scanArticle, `UPDATE site.articles SET `+strings.Join(s.sets, ", ")+
		` WHERE id = $`+strconv.Itoa(len(s.args))+` RETURNING `+articleColumns, s.args...)
}

// DeleteArticle removes an article.
func (p Postgres) DeleteArticle(ctx context.Context, id string) (bool, error) {
	tag, err := p.db.Exec(ctx, `DELETE FROM site.articles WHERE id = $1`, id)
	return tag.RowsAffected() > 0, err
}

/* ── events ──────────────────────────────────────────────────────────── */

// eventColumns read from site.events alone, so RETURNING can use them too;
// the names come from scalar subqueries.
const eventColumns = `id::text, slug, title, starts_at, ends_at, location_text, cover_image_url, body_md, form_slug, status,
	branch_id::text, (SELECT name FROM configuration.branches b WHERE b.id = branch_id), area,
	coach_id::text, (SELECT name FROM gym.coaches c WHERE c.id = coach_id),
	organiser_user_id::text, (SELECT full_name FROM configuration.users u WHERE u.id = organiser_user_id),
	crm_event_id::text, created_at, updated_at`

func scanEvent(row pgx.Row) (*Event, error) {
	var e Event
	var starts, created, updated time.Time
	var ends *time.Time
	if err := row.Scan(&e.ID, &e.Slug, &e.Title, &starts, &ends, &e.Location, &e.CoverImage, &e.BodyMD, &e.FormSlug,
		&e.Status, &e.BranchID, &e.BranchName, &e.Area, &e.CoachID, &e.CoachName, &e.OrganiserUserID, &e.OrganiserName,
		&e.CRMEventID, &created, &updated); err != nil {
		return nil, err
	}
	e.StartsAt, e.EndsAt = httpx.JSTime(starts), httpx.NewJSTime(ends)
	e.CreatedAt, e.UpdatedAt = httpx.JSTime(created), httpx.JSTime(updated)
	return &e, nil
}

// Events lists events soonest first.
func (p Postgres) Events(ctx context.Context, f EventFilter) ([]Event, error) {
	return many(ctx, p.db, scanEvent, `SELECT `+eventColumns+` FROM site.events
		WHERE $1 = false OR status = 'published' ORDER BY starts_at ASC, created_at DESC`, f.PublishedOnly)
}

// EventByID reads one event, nil when none.
func (p Postgres) EventByID(ctx context.Context, id string) (*Event, error) {
	return one(scanEvent, p.db.QueryRow(ctx, `SELECT `+eventColumns+` FROM site.events WHERE id = $1`, id))
}

// EventBySlug reads one event by slug, published only when asked.
func (p Postgres) EventBySlug(ctx context.Context, slug string, publishedOnly bool) (*Event, error) {
	return one(scanEvent, p.db.QueryRow(ctx, `SELECT `+eventColumns+` FROM site.events
		WHERE slug = $1 AND ($2 = false OR status = 'published')`, slug, publishedOnly))
}

// InsertEvent writes a new event; ErrSlugTaken on a duplicate slug.
func (p Postgres) InsertEvent(ctx context.Context, in EventInput, userID string, at time.Time) (*Event, error) {
	return write(ctx, p.db, scanEvent, `INSERT INTO site.events
		(slug, title, starts_at, ends_at, location_text, cover_image_url, body_md, form_slug, status, created_by, created_at, updated_at,
		 branch_id, area, coach_id, organiser_user_id)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11, $12, $13, $14, $15) RETURNING `+eventColumns,
		in.Slug, in.Title, in.StartsAt, in.EndsAt, in.Location, in.CoverImage, in.BodyMD, in.FormSlug, in.Status, userID, at,
		in.BranchID, in.Area, in.CoachID, in.OrganiserUserID)
}

// InTx runs fn on one transaction (a savepoint inside a test transaction).
func (p Postgres) InTx(ctx context.Context, fn func(Repository, database.Querier) error) error {
	return database.WithTx(ctx, p.db, func(tx pgx.Tx) error { return fn(Postgres{db: tx}, tx) })
}

// UpdateEvent applies the set fields; nil when the event does not exist.
func (p Postgres) UpdateEvent(ctx context.Context, id string, in EventPatch, at time.Time) (*Event, error) {
	var s setList
	if in.Slug != nil {
		s.add("slug", *in.Slug)
	}
	if in.Title != nil {
		s.add("title", *in.Title)
	}
	if in.StartsAt != nil {
		s.add("starts_at", *in.StartsAt)
	}
	if in.EndsAt != nil {
		s.add("ends_at", *in.EndsAt)
	}
	if in.Location != nil {
		s.add("location_text", *in.Location)
	}
	if in.CoverImage != nil {
		s.add("cover_image_url", *in.CoverImage)
	}
	if in.BodyMD != nil {
		s.add("body_md", *in.BodyMD)
	}
	if in.FormSlug != nil {
		s.add("form_slug", *in.FormSlug)
	}
	if in.Status != nil {
		s.add("status", *in.Status)
	}
	if in.BranchID != nil {
		s.add("branch_id", *in.BranchID)
	}
	if in.Area != nil {
		s.add("area", *in.Area)
	}
	if in.CoachID != nil {
		s.add("coach_id", *in.CoachID)
	}
	if in.OrganiserUserID != nil {
		s.add("organiser_user_id", *in.OrganiserUserID)
	}
	s.add("updated_at", at)
	s.args = append(s.args, id)
	return write(ctx, p.db, scanEvent, `UPDATE site.events SET `+strings.Join(s.sets, ", ")+
		` WHERE id = $`+strconv.Itoa(len(s.args))+` RETURNING `+eventColumns, s.args...)
}

// DeleteEvent removes an event.
func (p Postgres) DeleteEvent(ctx context.Context, id string) (bool, error) {
	tag, err := p.db.Exec(ctx, `DELETE FROM site.events WHERE id = $1`, id)
	return tag.RowsAffected() > 0, err
}
