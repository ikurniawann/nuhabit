package gymcredits

import "testing"

// A PT package has no price tag online and no path around the PT order.
func TestPTPackageSoldOnSiteOnly(t *testing.T) {
	e := setup(t)
	pkg := e.pkg("Go PT", 5, 2_000_000, 60, nil)
	e.exec(`WITH ct AS (INSERT INTO gym.class_types (name, default_duration_min, default_credit_cost, default_capacity, is_personal)
		VALUES ('PT Go ' || $1::text, 60, 1, 1, true) RETURNING id)
		UPDATE gym.credit_packages SET is_public = true, applicable_class_type_ids = ARRAY[(SELECT id FROM ct)] WHERE id = $1::uuid`, pkg)

	listed := func(raw any) bool {
		for _, p := range raw.([]any) {
			if p.(map[string]any)["id"] == pkg {
				return true
			}
		}
		return false
	}
	if listed(e.data(asMember, "GET", "/api/member-portal/gym/credits/packages", nil)["packages"]) {
		t.Fatal("member top-up lists a PT package")
	}
	if listed(e.data(asMember, "GET", "/api/public/site/plans", nil)["plans"]) {
		t.Fatal("site price list has a PT package")
	}
	const msg = "Paket PT dibeli di studio lewat pengajuan paket PT: pilih trainer, lalu member dan trainer menyetujui"
	e.fail(asMember, "POST", "/api/member-portal/gym/credits/purchases", map[string]any{"package_id": pkg, "method": "qris"}, 409, msg)
	e.fail(asStaff, "POST", "/api/gym/credits/"+e.member.CustomerID+"/sell", map[string]any{"package_id": pkg, "payment_method": "card"}, 409, msg)
}
