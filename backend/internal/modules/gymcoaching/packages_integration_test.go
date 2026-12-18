package gymcoaching

import (
	"slices"
	"testing"

	"nuhabit/backend/internal/platform/testutil"
)

// orderFixture is a fixture whose coach has a linked account, with a cashier
// and a manager who may fix sales.
type orderFixture struct {
	*fixture
	coachUser, desk, manager map[string]string
}

func newOrderFixture(t *testing.T) orderFixture {
	coach, cashier := testutil.CreateStaff(t, testutil.StaffOptions{}), testutil.CreateStaff(t, testutil.StaffOptions{})
	f := newFixture(t)
	if _, err := f.tx.Exec(f.ctx, `UPDATE gym.coaches SET user_id = $2 WHERE id = $1`, f.coach, coach.UserID); err != nil {
		t.Fatal(err)
	}
	return orderFixture{fixture: f,
		coachUser: map[string]string{"X-Test-Staff": coach.UserID, "X-Test-Grants": `{"gym.pt":["read_own","update"]}`},
		desk:      map[string]string{"X-Test-Staff": cashier.UserID, "X-Test-Grants": `{"gym.pt":["read","create"],"gym.credits":["read","create"]}`},
		manager:   map[string]string{"X-Test-Staff": cashier.UserID, "X-Test-Grants": `{"gym.pt":["read"],"gym.credits":["read","create","update"]}`},
	}
}

const (
	staffOrders  = "/api/gym/pt/package-orders"
	memberOrders = "/api/member-portal/gym/pt/package-orders"
)

func (f orderFixture) book(member, coach, at string) response {
	return f.asStaff("POST", "/api/gym/pt/appointments", map[string]any{
		"coach_id": coach, "class_type_id": f.pt, "starts_at": iso(wib(at)), "customer_ids": []string{member}})
}

func TestPTPackageOrder(t *testing.T) {
	f := newOrderFixture(t)
	alice, budi := f.member("Alice", 0, 0), f.member("Budi", 0, 0)
	order := map[string]any{"package_id": f.ptPackage, "coach_id": f.coach}
	card := map[string]any{"payment_method": "card"}

	// The trainer must be able to approve: no account, no order.
	expect(t, f.asMember(alice, "POST", memberOrders, map[string]any{"package_id": f.ptPackage, "coach_id": f.otherCoach}), 409,
		"Trainer ini belum bisa menerima paket PT karena akunnya belum tertaut. Hubungi front desk")
	// A class package is no PT package.
	expect(t, f.asMember(alice, "POST", memberOrders, map[string]any{"package_id": f.openPackage, "coach_id": f.coach}), 409, "Paket PT ini tidak dijual di cabang trainer")

	opened := f.asMember(alice, "POST", memberOrders, order)
	expect(t, opened, 201, "")
	id := opened.data()["id"].(string)
	expect(t, f.asMember(alice, "POST", memberOrders, order), 409, "Pengajuan paket yang sama masih terbuka")

	// Opening it was Alice's approval; the trainer's is still missing, and
	// nobody but the trainer can give it.
	expect(t, f.do("POST", staffOrders+"/"+id+"/pay", f.desk, card), 409, "Coach PT "+f.sfx+" belum menyetujui paket ini")
	expect(t, f.do("POST", staffOrders+"/"+id+"/approve", f.desk, nil), 403, "Hanya Coach PT "+f.sfx+" yang bisa menyetujui paket ini")
	for _, c := range []struct {
		who  map[string]string
		want bool
	}{{f.desk, false}, {f.coachUser, true}} {
		// The desk also sees the orders already in the database.
		l := f.do("GET", staffOrders, c.who, nil).list()
		i := slices.IndexFunc(l, func(o any) bool { return o.(map[string]any)["id"] == id })
		if i < 0 || l[i].(map[string]any)["can_approve"] != c.want {
			t.Fatalf("can_approve, want %v: %v", c.want, l)
		}
	}
	expect(t, f.do("POST", staffOrders+"/"+id+"/approve", f.coachUser, nil), 200, "")
	expect(t, f.asMember(budi, "DELETE", memberOrders+"/"+id, nil), 404, "Pengajuan paket PT tidak ditemukan")

	// The trainer may not take the money for their own package.
	selfPay := map[string]string{"X-Test-Staff": f.coachUser["X-Test-Staff"], "X-Test-Grants": `{"gym.credits":["create"]}`}
	expect(t, f.do("POST", staffOrders+"/"+id+"/pay", selfPay, card), 409, "Trainer tidak bisa menerima pembayaran paketnya sendiri. Minta staf front desk lain")
	expect(t, f.do("POST", staffOrders+"/"+id+"/pay", f.desk, map[string]any{"payment_method": "ark_coin"}), 400, "Pilih metode bayar")

	paid := f.do("POST", staffOrders+"/"+id+"/pay", f.desk, card)
	expect(t, paid, 200, "")
	expect(t, f.do("POST", staffOrders+"/"+id+"/pay", f.desk, card), 409, "Paket PT ini sudah dibayar")
	if n := f.usable(alice, f.pt); n != 10 {
		t.Fatalf("alice has %d PT credits, want 10", n)
	}
	if got := f.scalar(`SELECT coach_id::text FROM gym.credit_lots WHERE purchase_id = $1`, paid.data()["purchase_id"]); got != f.coach {
		t.Fatalf("lot coach %s", got)
	}

	// The credits book her trainer and nobody else.
	expect(t, f.book(alice, f.otherCoach, "2031-03-05 07:00"), 409, "Kredit PT Alice "+f.sfx+" dibeli untuk trainer lain")
	booked := f.book(alice, f.coach, "2031-03-05 07:00")
	expect(t, booked, 201, "")

	// Moving the package is a correction: the desk cannot, a manager can.
	move := map[string]any{"coach_id": f.otherCoach, "reason": "Trainer cuti panjang"}
	expect(t, f.do("POST", staffOrders+"/"+id+"/move", f.desk, move), 403, "Insufficient permissions")
	expect(t, f.do("POST", staffOrders+"/"+id+"/move", f.manager, move), 200, "")
	expect(t, f.book(alice, f.coach, "2031-03-06 07:00"), 409, "Kredit PT Alice "+f.sfx+" dibeli untuk trainer lain")
	expect(t, f.book(alice, f.otherCoach, "2031-03-06 07:00"), 201, "")

	// The session booked before the move still draws from the package.
	f.now = wib("2031-03-05 08:30")
	expect(t, f.asStaff("POST", "/api/gym/pt/appointments/"+booked.data()["id"].(string), map[string]any{"action": "complete"}), 200, "")
	if n := f.usable(alice, f.pt); n != 9 {
		t.Fatalf("alice has %d PT credits after one session, want 9", n)
	}
}

func TestPTPackageOrderFromDesk(t *testing.T) {
	f := newOrderFixture(t)
	alice, budi := f.member("Alice", 0, 0), f.member("Budi", 0, 0)
	card := map[string]any{"payment_method": "card"}
	open := func(member string) string {
		res := f.do("POST", staffOrders, f.desk, map[string]any{"customer_id": member, "package_id": f.ptPackage, "coach_id": f.coach})
		expect(t, res, 201, "")
		id := res.data()["id"].(string)
		expect(t, f.do("POST", staffOrders+"/"+id+"/approve", f.coachUser, nil), 200, "")
		return id
	}

	id := open(alice)
	expect(t, f.do("POST", staffOrders+"/"+id+"/pay", f.desk, card), 409, "Member belum menyetujui paket ini di aplikasi")
	expect(t, f.asMember(budi, "POST", memberOrders+"/"+id+"/approve", nil), 404, "Pengajuan paket PT tidak ditemukan")
	expect(t, f.asMember(alice, "POST", memberOrders+"/"+id+"/approve", nil), 200, "")

	// Both approved a price; a new one needs a new order.
	if _, err := f.tx.Exec(f.ctx, `UPDATE gym.credit_packages SET price_idr = 5000000 WHERE id = $1`, f.ptPackage); err != nil {
		t.Fatal(err)
	}
	expect(t, f.do("POST", staffOrders+"/"+id+"/pay", f.desk, card), 409, "Harga atau isi paket berubah sejak disetujui. Batalkan, lalu buat pengajuan baru")
	expect(t, f.do("POST", staffOrders+"/"+id+"/cancel", f.desk, map[string]any{"reason": "Harga baru"}), 200, "")
	expect(t, f.do("POST", staffOrders+"/"+id+"/approve", f.coachUser, nil), 409, "Pengajuan paket PT ini sudah dibatalkan")

	late := open(budi)
	f.now = f.now.Add(orderTTL)
	expect(t, f.asMember(budi, "POST", memberOrders+"/"+late+"/approve", nil), 409, "Pengajuan paket PT ini sudah kedaluwarsa. Buat pengajuan baru")

	// A coach lists only the orders that name them.
	if l := f.do("GET", staffOrders, f.coachUser, nil).list(); len(l) != 2 {
		t.Fatalf("coach sees %d orders, want 2", len(l))
	}
}

// Credits sold for two trainers are counted apart: a session with one does
// not use up the other's.
func TestCreditsPerTrainer(t *testing.T) {
	f := newOrderFixture(t)
	alice := f.member("Alice", 0, 0)
	for _, coach := range []string{f.coach, f.otherCoach} {
		lot := f.id(`INSERT INTO gym.credit_lots (customer_id, package_id, credits, expires_at, coach_id) VALUES ($1, $2, 1, '2032-01-01', $3)`, alice, f.ptPackage, coach)
		if _, err := f.tx.Exec(f.ctx, `INSERT INTO gym.credit_ledger (customer_id, type, amount, lot_id, source_type) VALUES ($1, 'top_up', 1, $2, 'admin')`, alice, lot); err != nil {
			t.Fatal(err)
		}
	}
	expect(t, f.book(alice, f.coach, "2031-03-05 07:00"), 201, "")
	expect(t, f.book(alice, f.coach, "2031-03-06 07:00"), 409, "Kredit PT Alice "+f.sfx+" dibeli untuk trainer lain")
	expect(t, f.book(alice, f.otherCoach, "2031-03-06 07:00"), 201, "")
	expect(t, f.book(alice, f.otherCoach, "2031-03-07 07:00"), 409, "Kredit PT Alice "+f.sfx+" tidak cukup (tersedia 0, perlu 1)")
}
