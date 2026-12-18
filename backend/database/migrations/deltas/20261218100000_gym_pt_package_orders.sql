-- Paket PT dijual di studio, terikat ke satu trainer, dan disetujui member
-- serta trainer sebelum front desk menerima pembayaran.
--
--   1. gym.credit_purchases.coach_id dan gym.credit_lots.coach_id: trainer
--      yang dipilih saat membeli paket PT. NULL (kredit lama, kredit kelas)
--      berlaku untuk semua coach.
--   2. gym.pt_package_orders: pengajuan paket PT. Pembelian baru tercatat di
--      gym.credit_purchases saat front desk menerima pembayaran (purchase_id).
--      Pengajuan 'open' yang lewat expires_at dianggap kedaluwarsa.
--   3. Booking kelas dibuka 14 hari sebelumnya. Hanya aturan yang masih
--      memakai default lama (7 hari) yang diubah.
--
-- Idempotent: aman dijalankan ulang.

ALTER TABLE gym.credit_purchases
  ADD COLUMN IF NOT EXISTS coach_id uuid REFERENCES gym.coaches (id) ON DELETE RESTRICT;
ALTER TABLE gym.credit_lots
  ADD COLUMN IF NOT EXISTS coach_id uuid REFERENCES gym.coaches (id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS idx_gym_credit_purchases_coach ON gym.credit_purchases (coach_id) WHERE coach_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_gym_credit_lots_coach ON gym.credit_lots (coach_id) WHERE coach_id IS NOT NULL;

DO $$
BEGIN
  IF to_regclass('gym.pt_package_orders') IS NULL THEN
    UPDATE gym.business_rules
       SET rules = jsonb_set(rules, '{bookingOpensDaysBefore}', '14'), updated_at = now()
     WHERE rules->>'bookingOpensDaysBefore' = '7';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS gym.pt_package_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES pos.pos_customers (id) ON DELETE RESTRICT,
  package_id uuid NOT NULL REFERENCES gym.credit_packages (id) ON DELETE RESTRICT,
  coach_id uuid NOT NULL REFERENCES gym.coaches (id) ON DELETE RESTRICT,
  branch_id uuid REFERENCES configuration.branches (id) ON DELETE SET NULL,
  sessions int NOT NULL CHECK (sessions > 0),
  price_idr numeric(14, 2) NOT NULL CHECK (price_idr >= 0),
  source text NOT NULL CHECK (source IN ('member', 'front_desk')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'paid', 'cancelled')),
  member_approved_at timestamptz,
  coach_approved_at timestamptz,
  coach_approved_by uuid REFERENCES configuration.users (id) ON DELETE SET NULL,
  purchase_id uuid UNIQUE REFERENCES gym.credit_purchases (id) ON DELETE RESTRICT,
  paid_by uuid REFERENCES configuration.users (id) ON DELETE SET NULL,
  cancel_reason text,
  -- Paket yang sudah lunas dipindah ke trainer lain (trainer cuti atau keluar).
  moved_by uuid REFERENCES configuration.users (id) ON DELETE SET NULL,
  move_reason text,
  created_by uuid REFERENCES configuration.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  CHECK (status <> 'paid' OR (purchase_id IS NOT NULL AND member_approved_at IS NOT NULL AND coach_approved_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS idx_gym_pt_package_orders_customer ON gym.pt_package_orders (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gym_pt_package_orders_coach ON gym.pt_package_orders (coach_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gym_pt_package_orders_status ON gym.pt_package_orders (status, created_at DESC);
