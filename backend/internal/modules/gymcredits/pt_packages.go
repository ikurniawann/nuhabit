package gymcredits

import (
	"context"

	"github.com/jackc/pgx/v5"

	"nuhabit/backend/internal/platform/database"
)

// PT packages are credit packages that name a personal training class type.
// They are sold at the studio for one trainer: gym-coaching runs the order
// and both approvals, then sells here through SellPackageTx with a CoachID.

// PTPackage is a PT package on sale: Sessions credits with one trainer.
type PTPackage struct {
	ID           string  `json:"id"`
	Name         string  `json:"name"`
	Description  *string `json:"description"`
	Sessions     int     `json:"sessions"`
	PriceIdr     float64 `json:"price_idr"`
	ValidityDays int     `json:"validity_days"`
}

// PTPackages lists the PT packages sold at branchID (nil = base prices).
func (s *Service) PTPackages(ctx context.Context, q database.Querier, branchID *string) ([]PTPackage, error) {
	return s.repo.PTPackages(ctx, q, branchID)
}

// MovePTPurchase hands a PT purchase and the credits left on it to another
// trainer.
func (s *Service) MovePTPurchase(ctx context.Context, q database.Querier, purchaseID, coachID string) error {
	return s.repo.SetPurchaseCoach(ctx, q, purchaseID, coachID)
}

func (Postgres) PTPackages(ctx context.Context, q database.Querier, branchID *string) ([]PTPackage, error) {
	rows, err := q.Query(ctx,
		`SELECT p.id::text, p.name, p.description, p.credits, COALESCE(bp.price_idr, p.price_idr)::float, p.validity_days
		   FROM gym.credit_packages p
		   LEFT JOIN gym.package_branch_prices bp ON bp.package_id = p.id AND bp.branch_id = $1::uuid
		  WHERE p.status = 'active' AND `+sellsPT+` AND (p.branch_id IS NULL OR p.branch_id = $1::uuid)
		  ORDER BY p.sort_order, p.credits`, branchID)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[PTPackage])
}

func (Postgres) SetPurchaseCoach(ctx context.Context, q database.Querier, purchaseID, coachID string) error {
	if _, err := q.Exec(ctx, `UPDATE gym.credit_purchases SET coach_id = $2, updated_at = now() WHERE id = $1`, purchaseID, coachID); err != nil {
		return err
	}
	_, err := q.Exec(ctx, `UPDATE gym.credit_lots SET coach_id = $2 WHERE purchase_id = $1`, purchaseID, coachID)
	return err
}
