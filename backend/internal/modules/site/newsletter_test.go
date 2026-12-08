package site

import (
	"encoding/json"
	"net/http/httptest"
	"strconv"
	"testing"
	"time"
)

func TestNormalizeEmail(t *testing.T) {
	for in, want := range map[string]string{"  Ayu@Mail.COM ": "ayu@mail.com", "a.b+c@x.co.id": "a.b+c@x.co.id"} {
		if got, ok := NormalizeEmail(in); !ok || got != want {
			t.Errorf("%q: got %q %v, want %q", in, got, ok, want)
		}
	}
	for _, in := range []string{"", "ayu", "ayu@mail", "a b@x.co", "@x.co", string(make([]byte, 255)) + "@x.co"} {
		if _, ok := NormalizeEmail(in); ok {
			t.Errorf("%q accepted", in)
		}
	}
}

func TestLikelyBot(t *testing.T) {
	now := time.UnixMilli(1_800_000_000_000)
	ms := func(d time.Duration) json.Number { return json.Number(strconv.FormatInt(now.Add(-d).UnixMilli(), 10)) }
	cases := []struct {
		body map[string]any
		bot  bool
	}{
		{map[string]any{"email": "a@b.co"}, false},
		{map[string]any{"form_started_at": ms(10 * time.Second)}, false},
		{map[string]any{"form_started_at": float64(now.Add(-10 * time.Second).UnixMilli())}, false},
		{map[string]any{"website_url": "http://spam"}, true},
		{map[string]any{"website_url": "  "}, false},
		{map[string]any{"form_started_at": ms(time.Second)}, true},
		{map[string]any{"form_started_at": ms(-time.Minute)}, true},
		{map[string]any{"form_started_at": ms(25 * time.Hour)}, true},
	}
	for i, c := range cases {
		if got := LikelyBot(c.body, now); got != c.bot {
			t.Errorf("case %d %v: bot %v, want %v", i, c.body, got, c.bot)
		}
	}
}

func TestCSVCell(t *testing.T) {
	for in, want := range map[string]string{"=HYPERLINK(1)": "'=HYPERLINK(1)", "+1": "'+1", "-2": "'-2", "@x": "'@x", "ayu@mail.com": "ayu@mail.com", "": ""} {
		if got := CSVCell(in); got != want {
			t.Errorf("%q: got %q, want %q", in, got, want)
		}
	}
}

func TestFilterOf(t *testing.T) {
	f, err := FilterOf(httptest.NewRequest("GET", "/api/site/newsletter?q=Ayu&status=unsubscribed&page=3&limit=20", nil))
	if err != nil || f.Query != "Ayu" || f.Status != SubscriberUnsubscribed || f.Page != 3 || f.Limit != 20 {
		t.Fatalf("filter %+v %v", f, err)
	}
	f, err = FilterOf(httptest.NewRequest("GET", "/api/site/newsletter", nil))
	if err != nil || f.Page != 1 || f.Limit != subscriberLimit || f.Status != "" {
		t.Fatalf("defaults %+v %v", f, err)
	}
	for _, q := range []string{"status=gone", "page=0", "page=x", "limit=500"} {
		if _, err := FilterOf(httptest.NewRequest("GET", "/api/site/newsletter?"+q, nil)); err == nil {
			t.Errorf("%s accepted", q)
		}
	}
}

func TestSubscriberFilterWhere(t *testing.T) {
	where, args := SubscriberFilter{Query: " 50%_A ", Status: SubscriberActive}.where()
	if where != "true AND status = $1 AND email LIKE $2" || len(args) != 2 || args[1] != `%50\%\_a%` {
		t.Fatalf("where %q %v", where, args)
	}
}
