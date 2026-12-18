package gymcoaching

import (
	"context"
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"

	"nuhabit/backend/internal/platform/httpx"
)

// PT packages are sold at the studio for one trainer. An order opens in the
// member app or at the desk, the member and the trainer each approve it from
// their own account, and the desk then takes the payment, which sells the
// package through gym-credits.

// orderTTL is how long an unpaid order stays open.
const orderTTL = 7 * 24 * time.Hour

// PTPackage is a PT package on sale.
type PTPackage struct {
	ID           string  `json:"id"`
	Name         string  `json:"name"`
	Description  *string `json:"description"`
	Sessions     int     `json:"sessions"`
	PriceIdr     float64 `json:"price_idr"`
	ValidityDays int     `json:"validity_days"`
}

// PTSale is a paid order handed to gym-credits.
type PTSale struct {
	CustomerID, PackageID, CoachID, CashierID string
	BranchID                                  *string
	Payment
}

// Payment is how the desk took the money.
type Payment struct {
	PaymentMethod string  `json:"payment_method"`
	DiscountIdr   float64 `json:"discount_idr"`
	VoucherCode   string  `json:"voucher_code"`
	Note          *string `json:"note"`
}

// PackageSales sells PT packages (owned by gym-credits).
type PackageSales interface {
	// PTPackages lists the packages on sale at the branch (nil = base prices).
	PTPackages(ctx context.Context, q Q, branchID *string) ([]PTPackage, error)
	// SellPTPackage records the paid sale, issues the credits bound to the
	// coach and returns the purchase id.
	SellPTPackage(ctx context.Context, q Q, sale PTSale) (string, error)
	// MovePTPurchase binds a purchase and its credits to another coach.
	MovePTPurchase(ctx context.Context, q Q, purchaseID, coachID string) error
}

// PackageOrder is a PT package order with its approvals.
type PackageOrder struct {
	ID               string        `json:"id"`
	CustomerID       string        `json:"customer_id"`
	CustomerName     *string       `json:"customer_name"`
	CustomerPhone    *string       `json:"customer_phone"`
	PackageID        string        `json:"package_id"`
	PackageName      string        `json:"package_name"`
	ValidityDays     int           `json:"validity_days"`
	CoachID          string        `json:"coach_id"`
	CoachName        string        `json:"coach_name"`
	BranchID         *string       `json:"branch_id"`
	BranchName       *string       `json:"branch_name"`
	Sessions         int           `json:"sessions"`
	PriceIdr         float64       `json:"price_idr"`
	Source           string        `json:"source"`
	Status           string        `json:"status"` // open | paid | cancelled | expired
	MemberApprovedAt *httpx.JSTime `json:"member_approved_at"`
	CoachApprovedAt  *httpx.JSTime `json:"coach_approved_at"`
	PurchaseID       *string       `json:"purchase_id"`
	ReceiptNumber    *string       `json:"receipt_number"`
	CashierName      *string       `json:"cashier_name"`
	CancelReason     *string       `json:"cancel_reason"`
	CreatedAt        httpx.JSTime  `json:"created_at"`
	ExpiresAt        httpx.JSTime  `json:"expires_at"`
	// CanApprove tells the staff list that the caller is the trainer whose
	// approval is missing.
	CanApprove bool `json:"can_approve"`
}

const orderSelect = `SELECT o.id::text, o.customer_id::text, c.name, c.phone, o.package_id::text, pk.name, pk.validity_days,
       o.coach_id::text, co.name, o.branch_id::text, b.name, o.sessions, o.price_idr::float, o.source,
       CASE WHEN o.status = 'open' AND o.expires_at <= $1 THEN 'expired' ELSE o.status END,
       o.member_approved_at, o.coach_approved_at, o.purchase_id::text, p.receipt_number, u.full_name, o.cancel_reason,
       o.created_at, o.expires_at
  FROM gym.pt_package_orders o
  JOIN pos.pos_customers c ON c.id = o.customer_id
  JOIN gym.credit_packages pk ON pk.id = o.package_id
  JOIN gym.coaches co ON co.id = o.coach_id
  LEFT JOIN configuration.branches b ON b.id = o.branch_id
  LEFT JOIN gym.credit_purchases p ON p.id = o.purchase_id
  LEFT JOIN configuration.users u ON u.id = o.paid_by`

func scanOrder(r pgx.CollectableRow) (PackageOrder, error) {
	var o PackageOrder
	var member, coach *time.Time
	var created, expires time.Time
	err := r.Scan(&o.ID, &o.CustomerID, &o.CustomerName, &o.CustomerPhone, &o.PackageID, &o.PackageName, &o.ValidityDays,
		&o.CoachID, &o.CoachName, &o.BranchID, &o.BranchName, &o.Sessions, &o.PriceIdr, &o.Source, &o.Status,
		&member, &coach, &o.PurchaseID, &o.ReceiptNumber, &o.CashierName, &o.CancelReason, &created, &expires)
	o.MemberApprovedAt, o.CoachApprovedAt = httpx.NewJSTime(member), httpx.NewJSTime(coach)
	o.CreatedAt, o.ExpiresAt = httpx.JSTime(created), httpx.JSTime(expires)
	return o, err
}

// OrderFilter narrows the order list; empty fields do not filter.
type OrderFilter struct{ CustomerID, CoachID string }

// PackageOrders lists orders, open ones first, then the latest, at most 200.
func (s *Service) PackageOrders(ctx context.Context, f OrderFilter) ([]PackageOrder, error) {
	rows, err := s.db.Query(ctx, orderSelect+`
 WHERE ($2::uuid IS NULL OR o.customer_id = $2) AND ($3::uuid IS NULL OR o.coach_id = $3)
 ORDER BY (o.status = 'open' AND o.expires_at > $1) DESC, o.created_at DESC
 LIMIT 200`, s.now(), nullable(f.CustomerID), nullable(f.CoachID))
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, scanOrder)
}

// lockOrder reads an order the caller may see for update.
func (s *Service) lockOrder(ctx context.Context, q Q, id string, visible func(PackageOrder) bool) (PackageOrder, error) {
	rows, err := q.Query(ctx, orderSelect+` WHERE o.id = $2 FOR UPDATE OF o`, s.now(), id)
	if err != nil {
		return PackageOrder{}, err
	}
	o, err := pgx.CollectExactlyOneRow(rows, scanOrder)
	if isNoRows(err) || (err == nil && !visible(o)) {
		return o, httpx.NotFound("Pengajuan paket PT tidak ditemukan")
	}
	return o, err
}

// openOrder is lockOrder for a step that needs the order still open.
func (s *Service) openOrder(ctx context.Context, q Q, id string, visible func(PackageOrder) bool) (PackageOrder, error) {
	o, err := s.lockOrder(ctx, q, id, visible)
	if err == nil && o.Status != "open" {
		err = conflict(map[string]string{
			"paid":      "Paket PT ini sudah dibayar",
			"cancelled": "Pengajuan paket PT ini sudah dibatalkan",
			"expired":   "Pengajuan paket PT ini sudah kedaluwarsa. Buat pengajuan baru",
		}[o.Status])
	}
	return o, err
}

// CoachPackages lists the PT packages at the prices of the coach's branch.
func (s *Service) CoachPackages(ctx context.Context, coachID string) ([]PTPackage, error) {
	branch, err := s.coachBranch(ctx, s.db, coachID, nil)
	if err != nil {
		return nil, err
	}
	if err := requireCoachAccount(ctx, s.db, coachID); err != nil {
		return nil, err
	}
	return s.ports.Packages.PTPackages(ctx, s.db, branch)
}

// requireCoachAccount refuses a coach without a staff account: nobody could
// give the trainer's approval.
func requireCoachAccount(ctx context.Context, q Q, coachID string) error {
	contact, err := LookupCoachContact(ctx, q, coachID)
	if err == nil && contact == nil {
		err = conflict("Trainer ini belum bisa menerima paket PT karena akunnya belum tertaut. Hubungi front desk")
	}
	return err
}

// OrderInput opens an order. ActorID is the desk account, "" for the member.
type OrderInput struct {
	CustomerID, PackageID, CoachID, ActorID string
}

// OrderPackage opens an order. A member who opens it has approved it; an
// order from the desk waits for the member's approval in the app.
func (s *Service) OrderPackage(ctx context.Context, in OrderInput) (string, error) {
	var id string
	err := s.inTx(ctx, func(q Q) error {
		var name *string
		var active *bool
		// The row lock serializes two taps of the same member.
		err := q.QueryRow(ctx, `SELECT name, is_active FROM pos.pos_customers WHERE id = $1 FOR UPDATE`, in.CustomerID).Scan(&name, &active)
		if isNoRows(err) {
			return httpx.NotFound("Member tidak ditemukan")
		}
		if err != nil {
			return err
		}
		if active != nil && !*active {
			return conflict("Keanggotaan member tidak aktif")
		}
		branch, err := s.coachBranch(ctx, q, in.CoachID, nil)
		if err != nil {
			return err
		}
		if err := requireCoachAccount(ctx, q, in.CoachID); err != nil {
			return err
		}
		pkg, err := s.packageOnSale(ctx, q, branch, in.PackageID)
		if err != nil {
			return err
		}
		var duplicate bool
		if err := q.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM gym.pt_package_orders
            WHERE customer_id = $1 AND package_id = $2 AND coach_id = $3 AND status = 'open' AND expires_at > $4)`,
			in.CustomerID, in.PackageID, in.CoachID, s.now()).Scan(&duplicate); err != nil {
			return err
		}
		if duplicate {
			return conflict("Pengajuan paket yang sama masih terbuka")
		}
		source, approved := "member", new(time.Time)
		*approved = s.now()
		if in.ActorID != "" {
			source, approved = "front_desk", nil
		}
		if err := q.QueryRow(ctx, `INSERT INTO gym.pt_package_orders
            (customer_id, package_id, coach_id, branch_id, sessions, price_idr, source, member_approved_at, created_by, expires_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING id::text`,
			in.CustomerID, pkg.ID, in.CoachID, branch, pkg.Sessions, pkg.PriceIdr, source, approved, nullable(in.ActorID), s.now().Add(orderTTL)).Scan(&id); err != nil {
			return err
		}
		member := "Member"
		if name != nil {
			member = *name
		}
		s.notifyStaff(ctx, q, in.CoachID, Notification{
			Type: packageNotice, Title: "Paket PT menunggu persetujuanmu",
			Body: fmt.Sprintf("%s memilih kamu untuk %s (%d sesi). Setujui di menu Personal Training.", member, pkg.Name, pkg.Sessions),
		})
		if source == "front_desk" {
			s.notify(ctx, q, in.CustomerID, Notification{
				Type: packageNotice, Title: "Setujui paket PT kamu",
				Body: fmt.Sprintf("Front desk menyiapkan %s (%d sesi). Cek trainer dan harganya di menu Personal training, lalu setujui.", pkg.Name, pkg.Sessions),
			})
		}
		return nil
	})
	return id, err
}

func (s *Service) packageOnSale(ctx context.Context, q Q, branchID *string, packageID string) (PTPackage, error) {
	list, err := s.ports.Packages.PTPackages(ctx, q, branchID)
	if err != nil {
		return PTPackage{}, err
	}
	i := slices.IndexFunc(list, func(p PTPackage) bool { return p.ID == packageID })
	if i < 0 {
		return PTPackage{}, conflict("Paket PT ini tidak dijual di cabang trainer")
	}
	return list[i], nil
}

// ApproveAsMember records the member's approval of their own order.
func (s *Service) ApproveAsMember(ctx context.Context, id, customerID string) error {
	return s.inTx(ctx, func(q Q) error {
		if _, err := s.openOrder(ctx, q, id, func(o PackageOrder) bool { return o.CustomerID == customerID }); err != nil {
			return err
		}
		_, err := q.Exec(ctx, `UPDATE gym.pt_package_orders SET member_approved_at = COALESCE(member_approved_at, $2), updated_at = now() WHERE id = $1`, id, s.now())
		return err
	})
}

// ApproveAsCoach records the trainer's approval: only the account linked to
// the order's coach may give it, whatever else that account is granted.
func (s *Service) ApproveAsCoach(ctx context.Context, id, userID string) error {
	return s.inTx(ctx, func(q Q) error {
		o, err := s.openOrder(ctx, q, id, func(PackageOrder) bool { return true })
		if err != nil {
			return err
		}
		contact, err := LookupCoachContact(ctx, q, o.CoachID)
		if err != nil {
			return err
		}
		if contact == nil || contact.UserID != userID {
			return httpx.Forbidden("Hanya " + o.CoachName + " yang bisa menyetujui paket ini")
		}
		if o.CoachApprovedAt != nil {
			return nil
		}
		if _, err := q.Exec(ctx, `UPDATE gym.pt_package_orders SET coach_approved_at = $2, coach_approved_by = $3, updated_at = now() WHERE id = $1`,
			id, s.now(), userID); err != nil {
			return err
		}
		s.notify(ctx, q, o.CustomerID, Notification{
			Type: packageNotice, Title: o.CoachName + " menyetujui paket PT kamu",
			Body: o.PackageName + " siap dibayar di front desk.",
		})
		return nil
	})
}

// CancelOrder closes an open order and tells the member why; visible limits
// whose orders the caller may cancel.
func (s *Service) CancelOrder(ctx context.Context, id, reason string, visible func(PackageOrder) bool) error {
	return s.inTx(ctx, func(q Q) error {
		o, err := s.openOrder(ctx, q, id, visible)
		if err != nil {
			return err
		}
		if _, err := q.Exec(ctx, `UPDATE gym.pt_package_orders SET status = 'cancelled', cancel_reason = $2, updated_at = now() WHERE id = $1`, id, reason); err != nil {
			return err
		}
		s.notify(ctx, q, o.CustomerID, Notification{
			Type: packageNotice, Title: "Pengajuan paket PT dibatalkan",
			Body: fmt.Sprintf("%s dengan %s dibatalkan. Alasan: %s", o.PackageName, o.CoachName, reason),
		})
		return nil
	})
}

// PayOrder takes the payment at the desk and sells the package. Both
// approvals must be in, and the trainer cannot be their own cashier.
func (s *Service) PayOrder(ctx context.Context, id, cashierID string, pay Payment) (string, error) {
	var purchaseID string
	err := s.inTx(ctx, func(q Q) error {
		o, err := s.openOrder(ctx, q, id, func(PackageOrder) bool { return true })
		if err != nil {
			return err
		}
		switch {
		case o.MemberApprovedAt == nil:
			return conflict("Member belum menyetujui paket ini di aplikasi")
		case o.CoachApprovedAt == nil:
			return conflict(o.CoachName + " belum menyetujui paket ini")
		}
		contact, err := LookupCoachContact(ctx, q, o.CoachID)
		if err != nil {
			return err
		}
		if contact != nil && contact.UserID == cashierID {
			return conflict("Trainer tidak bisa menerima pembayaran paketnya sendiri. Minta staf front desk lain")
		}
		pkg, err := s.packageOnSale(ctx, q, o.BranchID, o.PackageID)
		if err != nil {
			return err
		}
		if pkg.PriceIdr != o.PriceIdr || pkg.Sessions != o.Sessions {
			return conflict("Harga atau isi paket berubah sejak disetujui. Batalkan, lalu buat pengajuan baru")
		}
		if purchaseID, err = s.ports.Packages.SellPTPackage(ctx, q, PTSale{
			CustomerID: o.CustomerID, PackageID: o.PackageID, CoachID: o.CoachID, CashierID: cashierID, BranchID: o.BranchID, Payment: pay,
		}); err != nil {
			return err
		}
		if _, err := q.Exec(ctx, `UPDATE gym.pt_package_orders SET status = 'paid', purchase_id = $2, paid_by = $3, updated_at = now() WHERE id = $1`,
			id, purchaseID, cashierID); err != nil {
			return err
		}
		s.notify(ctx, q, o.CustomerID, Notification{
			Type: packageNotice, Title: "Paket PT aktif",
			Body: fmt.Sprintf("%s dengan %s: %d sesi siap dibooking.", o.PackageName, o.CoachName, o.Sessions),
		})
		return nil
	})
	return purchaseID, err
}

// MoveOrder hands a paid package to another trainer, for a trainer who is
// away or has left. Sessions already booked keep their coach and still draw
// from the package.
func (s *Service) MoveOrder(ctx context.Context, id, coachID, reason, actorID string) error {
	reason = strings.TrimSpace(reason)
	if len([]rune(reason)) < 3 {
		return httpx.BadRequest("Alasan pindah trainer wajib diisi")
	}
	return s.inTx(ctx, func(q Q) error {
		o, err := s.lockOrder(ctx, q, id, func(PackageOrder) bool { return true })
		if err != nil {
			return err
		}
		if o.PurchaseID == nil {
			return conflict("Hanya paket yang sudah dibayar yang bisa dipindah. Batalkan pengajuan ini dan buat yang baru")
		}
		if o.CoachID == coachID {
			return conflict("Paket ini sudah bersama trainer tersebut")
		}
		if _, err := s.coachBranch(ctx, q, coachID, nil); err != nil {
			return err
		}
		if err := s.ports.Packages.MovePTPurchase(ctx, q, *o.PurchaseID, coachID); err != nil {
			return err
		}
		var coach string
		if err := q.QueryRow(ctx, `UPDATE gym.pt_package_orders o SET coach_id = $2, moved_by = $3, move_reason = $4, updated_at = now()
          WHERE id = $1 RETURNING (SELECT name FROM gym.coaches WHERE id = $2)`, id, coachID, actorID, reason).Scan(&coach); err != nil {
			return err
		}
		s.notify(ctx, q, o.CustomerID, Notification{
			Type: packageNotice, Title: "Trainer paket PT kamu berganti",
			Body: fmt.Sprintf("%s sekarang bersama %s. Alasan: %s", o.PackageName, coach, reason),
		})
		s.notifyStaff(ctx, q, coachID, Notification{
			Type: packageNotice, Title: "Paket PT dipindah ke kamu",
			Body: fmt.Sprintf("%s dari %s sekarang bersama kamu.", o.PackageName, o.CoachName),
		})
		return nil
	})
}
