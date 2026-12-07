package site_test

import (
	"net/http"
	"strings"
	"testing"
	"time"

	"nuhabit/backend/internal/platform/testutil"
)

func TestNewsletterSubscribeListAndUnsubscribe(t *testing.T) {
	e := setup(t)
	manager := testutil.CreateStaff(t, testutil.StaffOptions{Menus: map[string][]string{"site.newsletter": {"read", "update", "delete"}}})
	email := "go-test-" + testutil.RandomHex(4) + "@nuhabit.test"
	started := fixedNow.Add(-time.Minute).UnixMilli()
	body := map[string]any{"email": "  " + strings.ToUpper(email) + " ", "form_started_at": started, "utm_source": "ig", "landing_page": "https://nuhabit.reddie.id/?utm_source=ig"}

	if got := e.data(nil, "POST", "/api/public/site/newsletter", body); got["status"] != "subscribed" {
		t.Fatalf("first sign-up %v", got)
	}
	if got := e.data(nil, "POST", "/api/public/site/newsletter", body); got["status"] != "already_subscribed" {
		t.Fatalf("second sign-up %v", got)
	}
	e.call(nil, "POST", "/api/public/site/newsletter", map[string]any{"email": "nope", "form_started_at": started}, http.StatusBadRequest)
	// A bot is answered like a person and stored nowhere.
	bot := "go-bot-" + testutil.RandomHex(4) + "@nuhabit.test"
	e.data(nil, "POST", "/api/public/site/newsletter", map[string]any{"email": bot, "website_url": "x"})

	path := "/api/site/newsletter?q=" + email
	e.call(nil, "GET", path, nil, http.StatusUnauthorized)
	e.call(&e.viewer, "GET", path, nil, http.StatusForbidden)
	page := e.data(&manager, "GET", path, nil)
	items, _ := page["items"].([]any)
	if len(items) != 1 {
		t.Fatalf("list %v", page)
	}
	row := items[0].(map[string]any)
	if row["email"] != email || row["status"] != "subscribed" || row["utm_source"] != "ig" || row["unsubscribe_token"] != nil {
		t.Fatalf("row %v", row)
	}
	if got := e.data(&manager, "GET", "/api/site/newsletter?q="+bot, nil); got["total"].(float64) != 0 {
		t.Fatalf("bot stored %v", got)
	}

	var token string
	if err := e.tx.QueryRow(e.ctx, `SELECT unsubscribe_token FROM site.newsletter_subscribers WHERE email = $1`, email).Scan(&token); err != nil {
		t.Fatal(err)
	}
	e.call(nil, "POST", "/api/public/site/newsletter/unsubscribe", map[string]any{"token": strings.Repeat("0", 64)}, http.StatusNotFound)
	e.data(nil, "POST", "/api/public/site/newsletter/unsubscribe", map[string]any{"token": token})
	row = e.data(&manager, "GET", path, nil)["items"].([]any)[0].(map[string]any)
	if row["status"] != "unsubscribed" || row["unsubscribed_at"] == nil {
		t.Fatalf("after unsubscribe %v", row)
	}
	if got := e.data(nil, "POST", "/api/public/site/newsletter", body); got["status"] != "resubscribed" {
		t.Fatalf("resubscribe %v", got)
	}

	id := row["id"].(string)
	if got := e.data(&manager, "PATCH", "/api/site/newsletter/"+id, map[string]any{"status": "unsubscribed"}); got["status"] != "unsubscribed" {
		t.Fatalf("patch %v", got)
	}
	r := testutil.AsStaff(testutil.Request("GET", "/api/site/newsletter/export?q="+email, nil), manager)
	rec, _ := testutil.Do(t, e.mux, r)
	if rec.Code != http.StatusOK || !strings.Contains(rec.Body.String(), email+",unsubscribed,") {
		t.Fatalf("export %d %s", rec.Code, rec.Body.String())
	}
	e.data(&manager, "DELETE", "/api/site/newsletter/"+id, nil)
	e.call(&manager, "DELETE", "/api/site/newsletter/"+id, nil, http.StatusNotFound)
}
