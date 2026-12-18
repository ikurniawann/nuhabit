package demo

import (
	"bytes"
	"context"
	"testing"

	"nuhabit/backend/internal/platform/testutil"
)

// The walkthrough gives every order state a member, keeps its credits in
// step with the ledger, adds nothing on a re-run and goes away with Remove.
func TestWalkthrough(t *testing.T) {
	tx := testutil.Tx(t)
	ctx := context.Background()
	if scalar(t, tx, `SELECT count(*)::text FROM gym.credit_packages WHERE name IN ('PT 1 Sesi', 'PT 10 Sesi', '10 Visit Pack')`) != "3" {
		t.Skip("no seeded demo catalog in this database")
	}
	// Start without the members a previous -add left in the database. Add
	// itself stays out of this test: site-demo.sql commits.
	if _, err := removeRows(ctx, tx, fixtures); err != nil {
		t.Fatal(err)
	}
	if _, err := EnsureUsers(ctx, tx, Options{}); err != nil {
		t.Fatal(err)
	}
	counts := func() string {
		return scalar(t, tx, `SELECT concat_ws(' ', (SELECT count(*) FROM gym.credit_purchases), (SELECT count(*) FROM gym.credit_ledger),
			(SELECT count(*) FROM gym.bookings), (SELECT count(*) FROM gym.pt_package_orders), (SELECT count(*) FROM gym.pt_appointments),
			(SELECT count(*) FROM gym.coach_availability))`)
	}
	add := func() {
		t.Helper()
		if ok, err := addWalkthrough(ctx, tx); err != nil || !ok {
			t.Fatalf("walkthrough: %v %v", ok, err)
		}
	}
	add()
	first := counts()
	if got := scalar(t, tx, `SELECT string_agg(format('%s:%s%s%s%s%s', c.name, o.status,
		  CASE WHEN o.expires_at <= now() AND o.status = 'open' THEN ' lapsed' END,
		  CASE WHEN o.member_approved_at IS NOT NULL THEN ' member' END,
		  CASE WHEN o.coach_approved_at IS NOT NULL THEN ' coach' END,
		  CASE WHEN o.moved_by IS NOT NULL THEN ' moved' END), ', ' ORDER BY c.phone)
		FROM gym.pt_package_orders o JOIN pos.pos_customers c ON c.id = o.customer_id WHERE c.phone ~ '^08120000001[1-7]$'`); got !=
		"Demo Alya:open member, Demo Bima:open, Demo Citra:open member coach, Demo Dimas:paid member coach, "+
			"Demo Eka:cancelled member, Demo Fajar:open lapsed member, Demo Gita:paid member coach moved" {
		t.Fatalf("orders: %s", got)
	}
	if got := scalar(t, tx, `SELECT string_agg(format('%s %s', p.name, (SELECT sum(amount) FROM gym.credit_ledger g WHERE g.lot_id = l.id)), ', ' ORDER BY p.name)
		FROM gym.credit_lots l JOIN gym.credit_packages p ON p.id = l.package_id JOIN pos.pos_customers c ON c.id = l.customer_id WHERE c.phone = $1`,
		memberPhone); got != "10 Visit Pack 7, PT 10 Sesi 8" {
		t.Fatalf("demo member credits: %s", got)
	}

	exec(t, tx, `UPDATE gym.pt_package_orders o SET expires_at = now() - interval '1 day' FROM pos.pos_customers c WHERE c.id = o.customer_id AND c.name = 'Demo Alya'`)
	add()
	if again := counts(); again != first {
		t.Fatalf("a re-run changed the rows: %s -> %s", first, again)
	}
	if got := scalar(t, tx, `SELECT (expires_at > now())::text FROM gym.pt_package_orders o JOIN pos.pos_customers c ON c.id = o.customer_id WHERE c.name = 'Demo Alya'`); got != "true" {
		t.Fatal("a re-run must reopen the lapsed order")
	}

	if err := Remove(ctx, tx, false, &bytes.Buffer{}); err != nil {
		t.Fatal(err)
	}
	if got := scalar(t, tx, `SELECT count(*)::text FROM pos.pos_customers WHERE phone ~ '^08120000001[1-7]$'`); got != "0" {
		t.Fatalf("members left: %s", got)
	}
	if got := scalar(t, tx, `SELECT count(*)::text FROM gym.coaches WHERE lower(name) = ANY($1)`, lower(Coaches)); got != "0" {
		t.Fatalf("trainer hours kept %s demo coaches", got)
	}
}
