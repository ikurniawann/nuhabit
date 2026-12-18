package demo

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"

	memberdomain "nuhabit/backend/internal/modules/memberportal/domain"
	"nuhabit/backend/internal/platform/database"
)

// Walkthrough rows on top of the demo catalog: trainer hours, and demo
// members whose purchases, bookings and PT package orders cover every state
// of the booking and purchase flows. The members sit on the fixture phone
// numbers, so Remove takes them with everything they own.

// orderState is where a demo PT package order stands.
type orderState string

const (
	waitingMember  orderState = "waiting_member"
	waitingTrainer orderState = "waiting_trainer"
	readyToPay     orderState = "ready_to_pay"
	paidOrder      orderState = "paid"
	movedOrder     orderState = "moved"
	cancelledOrder orderState = "cancelled"
	expiredOrder   orderState = "expired"
)

// walkthroughMembers is one member per order state; buys is what else the
// member bought.
var walkthroughMembers = []struct {
	phone, name string
	state       orderState
	buys        string
}{
	{"081200000011", "Demo Alya", waitingTrainer, "Starter 5"},
	{"081200000012", "Demo Bima", waitingMember, ""},
	{"081200000013", "Demo Citra", readyToPay, ""},
	{"081200000014", "Demo Dimas", paidOrder, "Pass 4 Minggu"},
	{"081200000015", "Demo Eka", cancelledOrder, ""},
	{"081200000016", "Demo Fajar", expiredOrder, ""},
	{"081200000017", "Demo Gita", movedOrder, "Pass 8 Minggu"},
}

const day = 24 * time.Hour

// walkthrough writes the rows on one transaction.
type walkthrough struct {
	tx                           pgx.Tx
	now                          time.Time
	coachID, coachUser, deskUser string
}

// addWalkthrough loads the rows and reports whether it could: the members
// need the accounts cmd/demo-users creates. Re-running adds nothing to a
// member who already has purchases or orders, and reopens orders that
// lapsed since the last run.
func addWalkthrough(ctx context.Context, tx pgx.Tx) (bool, error) {
	if _, err := tx.Exec(ctx, `INSERT INTO gym.coach_availability (coach_id, weekday, start_time, end_time)
		SELECT c.id, d, h.start_time, h.end_time
		FROM gym.coaches c CROSS JOIN generate_series(1, 7) AS d
		CROSS JOIN (VALUES ('08:00'::time, '12:00'::time), ('14:00', '20:00')) AS h(start_time, end_time)
		WHERE lower(c.name) = ANY($1) AND NOT EXISTS (SELECT 1 FROM gym.coach_availability a WHERE a.coach_id = c.id)`,
		lower(append([]string{coachName}, Coaches...))); err != nil {
		return false, fmt.Errorf("coach availability: %w", err)
	}

	w := walkthrough{tx: tx, now: time.Now()}
	var memberID string
	err := tx.QueryRow(ctx, `SELECT m.id::text, c.id::text, c.user_id::text, u.id::text
		FROM pos.pos_customers m, gym.coaches c, configuration.users u
		WHERE m.phone = $1 AND lower(c.name) = lower($2) AND c.user_id IS NOT NULL AND u.email = $3`,
		memberPhone, coachName, Account{Role: "gym_front_desk"}.Email()).Scan(&memberID, &w.coachID, &w.coachUser, &w.deskUser)
	if database.IsNoRows(err) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	if err := w.demoMember(ctx, memberID); err != nil {
		return false, fmt.Errorf("demo member: %w", err)
	}
	members := []string{memberPhone}
	for _, m := range walkthroughMembers {
		if err := w.orderMember(ctx, m.phone, m.name, m.buys, m.state); err != nil {
			return false, fmt.Errorf("%s: %w", m.name, err)
		}
		members = append(members, m.phone)
	}
	// Booking and check-in need the gym waiver.
	if _, err := tx.Exec(ctx, `UPDATE pos.pos_customers SET waiver_version = $2, waiver_accepted_at = $3
		WHERE phone = ANY($1) AND waiver_version IS DISTINCT FROM $2`, members, memberdomain.WaiverVersion, w.now); err != nil {
		return false, fmt.Errorf("waiver: %w", err)
	}
	return true, nil
}

// orderMember creates a member with a PT package order in the given state.
func (w walkthrough) orderMember(ctx context.Context, phone, name, buys string, state orderState) error {
	var id string
	var bought bool
	if err := w.tx.QueryRow(ctx, `INSERT INTO pos.pos_customers (phone, name, member_type, is_active) VALUES ($1, $2, 'registered', true)
		ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name
		RETURNING id::text, EXISTS (SELECT 1 FROM gym.credit_purchases WHERE customer_id = pos_customers.id)`, phone, name).Scan(&id, &bought); err != nil {
		return err
	}
	if err := ensureMemberProfile(ctx, w.tx, id); err != nil {
		return err
	}
	if buys != "" && !bought {
		if _, err := w.sell(ctx, id, buys, "", w.now.Add(-5*day)); err != nil {
			return err
		}
	}
	return w.order(ctx, id, "PT 10 Sesi", state)
}

// demoMember gives the member app account class credits, a paid PT package,
// past and coming classes and PT sessions, and an order to approve.
func (w walkthrough) demoMember(ctx context.Context, id string) error {
	var used bool
	if err := w.tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM gym.credit_purchases WHERE customer_id = $1)
		OR EXISTS (SELECT 1 FROM gym.bookings WHERE customer_id = $1)`, id).Scan(&used); err != nil {
		return err
	}
	if !used {
		purchase, err := w.sell(ctx, id, "10 Visit Pack", "", w.now.Add(-20*day))
		if err != nil {
			return err
		}
		if err := w.classes(ctx, id, purchase); err != nil {
			return err
		}
		if err := w.order(ctx, id, "PT 10 Sesi", paidOrder); err != nil {
			return err
		}
		if err := w.ptSessions(ctx, id); err != nil {
			return err
		}
	}
	return w.order(ctx, id, "PT 1 Sesi", waitingMember)
}

// sell records a paid purchase with its credits, as the desk sale does; a
// pass package gets its pass. coachID binds PT credits to a trainer.
func (w walkthrough) sell(ctx context.Context, customerID, pkg, coachID string, paidAt time.Time) (string, error) {
	var id, kind string
	if err := w.tx.QueryRow(ctx, `INSERT INTO gym.credit_purchases
		(customer_id, package_id, credits, price_idr, total_idr, channel, payment_method, status, coach_id, created_by, paid_at, created_at)
		SELECT $1, p.id, p.credits, p.price_idr, p.price_idr, 'front_desk', 'qris', 'paid', NULLIF($3, '')::uuid, $4, $5, $5
		FROM gym.credit_packages p WHERE p.name = $2
		RETURNING id::text, (SELECT kind FROM gym.credit_packages WHERE id = package_id)`,
		customerID, pkg, coachID, w.deskUser, paidAt).Scan(&id, &kind); err != nil {
		return "", fmt.Errorf("sell %s: %w", pkg, err)
	}
	if kind == "pass" {
		_, err := w.tx.Exec(ctx, `INSERT INTO gym.member_passes (customer_id, package_id, purchase_id, starts_at, ends_at)
			SELECT s.customer_id, p.id, s.id, s.paid_at, s.paid_at + p.validity_days * interval '1 day'
			FROM gym.credit_purchases s JOIN gym.credit_packages p ON p.id = s.package_id WHERE s.id = $1`, id)
		return id, err
	}
	_, err := w.tx.Exec(ctx, `WITH lot AS (
		  INSERT INTO gym.credit_lots (customer_id, package_id, purchase_id, credits, expires_at, coach_id, created_at)
		  SELECT s.customer_id, s.package_id, s.id, s.credits, s.paid_at + p.validity_days * interval '1 day', s.coach_id, s.paid_at
		  FROM gym.credit_purchases s JOIN gym.credit_packages p ON p.id = s.package_id WHERE s.id = $1
		  RETURNING id, customer_id, purchase_id, credits, created_at)
		INSERT INTO gym.credit_ledger (customer_id, type, amount, lot_id, source_type, source_id, note, idempotency_key, created_by, created_at)
		SELECT customer_id, 'top_up', credits, id, 'purchase', purchase_id, $2, 'gym-purchase:' || purchase_id::text, $3, created_at FROM lot`,
		id, pkg, w.deskUser)
	return id, err
}

// deduct takes one credit of a purchase for an attended session.
func (w walkthrough) deduct(ctx context.Context, purchaseID, source, sourceID, note string, at time.Time) error {
	_, err := w.tx.Exec(ctx, `INSERT INTO gym.credit_ledger (customer_id, type, amount, lot_id, source_type, source_id, note, idempotency_key, created_at)
		SELECT customer_id, 'class_deduction', -1, id, $2, $3::uuid, $4, 'demo:' || $3, $5 FROM gym.credit_lots WHERE purchase_id = $1`, purchaseID, source, sourceID, note, at)
	return err
}

// classes books the member on three past classes, each paid with a credit,
// and on two coming ones.
func (w walkthrough) classes(ctx context.Context, customerID, purchaseID string) error {
	for i, daysAgo := range []int{12, 7, 3} {
		start := w.at(-daysAgo, 7)
		// The session outlives its member, so a later run finds it again.
		if _, err := w.tx.Exec(ctx, `INSERT INTO gym.class_sessions
			  (class_type_id, coach_id, branch_id, area, starts_at, ends_at, capacity, credit_cost, status, notes, booking_opens_at, booking_closes_at)
			SELECT t.id, c.id, (SELECT id FROM configuration.branches WHERE is_active ORDER BY created_at LIMIT 1), 'Main Floor',
			       $1, $1::timestamptz + t.default_duration_min * interval '1 minute', t.default_capacity, 1, 'completed', $2,
			       $1::timestamptz - interval '14 days', $1
			FROM gym.class_types t, gym.coaches c WHERE t.name = $3 AND c.name = 'Rizky Ramadhan'
			ON CONFLICT DO NOTHING`,
			start, siteDemoNote, []string{"Engine Builder", "HYROX Fundamentals", "Strength Circuit"}[i]); err != nil {
			return fmt.Errorf("past class: %w", err)
		}
		var bookingID string
		if err := w.tx.QueryRow(ctx, `INSERT INTO gym.bookings (session_id, customer_id, status, source, checked_in_at, created_at)
			SELECT id, $1, 'completed', 'member', starts_at - interval '10 minutes', starts_at - interval '2 days'
			FROM gym.class_sessions WHERE starts_at = $2 AND notes = $3 LIMIT 1 RETURNING id::text`,
			customerID, start, siteDemoNote).Scan(&bookingID); err != nil {
			return fmt.Errorf("past booking: %w", err)
		}
		if err := w.deduct(ctx, purchaseID, "class_booking", bookingID, "Kelas demo", start); err != nil {
			return err
		}
	}
	_, err := w.tx.Exec(ctx, `INSERT INTO gym.bookings (session_id, customer_id, status, source)
		SELECT id, $1, 'confirmed', 'member' FROM (
		  SELECT DISTINCT ON ((starts_at AT TIME ZONE 'Asia/Jakarta')::date) id, starts_at FROM gym.class_sessions
		  WHERE status = 'published' AND notes = $2 AND starts_at > $3
		  ORDER BY (starts_at AT TIME ZONE 'Asia/Jakarta')::date, starts_at LIMIT 2) next`, customerID, siteDemoNote, w.now.Add(day))
	return err
}

// ptSessions gives the member two finished PT sessions, a confirmed one and
// a request, all with Demo Coach.
func (w walkthrough) ptSessions(ctx context.Context, customerID string) error {
	var purchaseID string
	if err := w.tx.QueryRow(ctx, `SELECT id::text FROM gym.credit_purchases WHERE customer_id = $1 AND coach_id = $2`, customerID, w.coachID).Scan(&purchaseID); err != nil {
		return err
	}
	for _, s := range []struct {
		day, hour int
		status    string
	}{{-10, 10, "completed"}, {-4, 10, "completed"}, {2, 10, "confirmed"}, {4, 15, "requested"}} {
		start := w.at(s.day, s.hour)
		done := s.status == "completed"
		charged := 0
		if done {
			charged = 1
		}
		var participantID string
		if err := w.tx.QueryRow(ctx, `WITH a AS (
			  INSERT INTO gym.pt_appointments (coach_id, class_type_id, starts_at, ends_at, capacity, credit_cost, status, confirmed_at, completed_at)
			  SELECT $1, t.id, $2, $2::timestamptz + interval '1 hour', 1, 1, $3,
			         CASE WHEN $3 <> 'requested' THEN LEAST($2::timestamptz, $6) END, CASE WHEN $4 THEN $2::timestamptz + interval '1 hour' END
			  FROM gym.class_types t WHERE t.name = 'Personal Training' RETURNING id)
			INSERT INTO gym.pt_participants (appointment_id, customer_id, status, credits_charged, checked_in_at)
			SELECT id, $5, $3, $7, CASE WHEN $4 THEN $2::timestamptz END FROM a RETURNING id::text`,
			w.coachID, start, s.status, done, customerID, w.now, charged).Scan(&participantID); err != nil {
			return fmt.Errorf("pt session: %w", err)
		}
		if done {
			if err := w.deduct(ctx, purchaseID, "pt_session", participantID, "Sesi PT demo", start); err != nil {
				return err
			}
		}
	}
	return nil
}

// order adds a PT package order with Demo Coach in the given state, or
// reopens the member's lapsed one.
func (w walkthrough) order(ctx context.Context, customerID, pkg string, state orderState) error {
	if state != expiredOrder {
		if _, err := w.tx.Exec(ctx, `UPDATE gym.pt_package_orders SET expires_at = $2 WHERE customer_id = $1 AND status = 'open' AND expires_at <= $3`,
			customerID, w.now.Add(7*day), w.now); err != nil {
			return err
		}
	}
	var exists bool
	if err := w.tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM gym.pt_package_orders o JOIN gym.credit_packages p ON p.id = o.package_id
		WHERE o.customer_id = $1 AND p.name = $2)`, customerID, pkg).Scan(&exists); err != nil || exists {
		return err
	}

	created := w.now.Add(-day)
	source, status, coachID := "member", "open", w.coachID
	var memberAt, coachAt *time.Time
	var purchaseID, reason, moveReason *string
	approved := created.Add(2 * time.Hour)
	switch state {
	case waitingMember:
		source = "front_desk"
	case waitingTrainer:
		memberAt = &created
	case readyToPay:
		memberAt, coachAt = &created, &approved
	case cancelledOrder:
		memberAt, status, reason = &created, "cancelled", ptr("Member pindah jadwal dan belum jadi mulai PT")
	case expiredOrder:
		created = w.now.Add(-9 * day)
		memberAt = &created
	case paidOrder, movedOrder:
		created = w.now.Add(-14 * day)
		approved = created.Add(2 * time.Hour)
		memberAt, coachAt, status = &created, &approved, "paid"
		if state == movedOrder {
			moveReason = ptr("Trainer cuti panjang")
			if err := w.tx.QueryRow(ctx, `SELECT id::text FROM gym.coaches WHERE name = 'Maya Kusuma'`).Scan(&coachID); err != nil {
				return err
			}
		}
		id, err := w.sell(ctx, customerID, pkg, coachID, created.Add(day))
		if err != nil {
			return err
		}
		purchaseID = &id
	}
	_, err := w.tx.Exec(ctx, `INSERT INTO gym.pt_package_orders (customer_id, package_id, coach_id, branch_id, sessions, price_idr, source, status,
		  member_approved_at, coach_approved_at, coach_approved_by, purchase_id, paid_by, cancel_reason, moved_by, move_reason, created_by, created_at, expires_at)
		SELECT $1, p.id, c.id, c.branch_id, p.credits, p.price_idr, $4, $5, $6, $7, CASE WHEN $7::timestamptz IS NOT NULL THEN $8::uuid END,
		       $9::uuid, CASE WHEN $9::uuid IS NOT NULL THEN $10::uuid END, $11, CASE WHEN $12::text IS NOT NULL THEN $10::uuid END, $12,
		       CASE WHEN $4 = 'front_desk' THEN $10::uuid END, $13, $14
		FROM gym.credit_packages p, gym.coaches c WHERE p.name = $2 AND c.id = $3`,
		customerID, pkg, coachID, source, status, memberAt, coachAt, w.coachUser, purchaseID, w.deskUser, reason, moveReason, created, created.Add(7*day))
	return err
}

// at is the given hour (WIB) days from today.
func (w walkthrough) at(days, hour int) time.Time {
	wib := time.FixedZone("WIB", 7*3600)
	t := w.now.In(wib)
	return time.Date(t.Year(), t.Month(), t.Day()+days, hour, 0, 0, 0, wib)
}

func ptr(s string) *string { return &s }
