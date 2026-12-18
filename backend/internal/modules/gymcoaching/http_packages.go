package gymcoaching

import (
	"net/http"
	"slices"
	"strings"

	"nuhabit/backend/internal/platform/auth"
	"nuhabit/backend/internal/platform/httpx"
	"nuhabit/backend/internal/platform/validate"
)

var payMethods = []string{"cash", "card", "transfer", "qris", "complimentary"}

func (h *handler) packages(w http.ResponseWriter, r *http.Request) error {
	coachID, err := queryUUID(r.URL.Query(), "coach_id")
	if err != nil {
		return err
	}
	if coachID == "" {
		return httpx.BadRequest("coach_id wajib diisi")
	}
	list, err := h.svc.CoachPackages(r.Context(), coachID)
	if err != nil {
		return err
	}
	return httpx.OK(w, list)
}

func (h *handler) staffPackages(w http.ResponseWriter, r *http.Request, _ *auth.User) error {
	return h.packages(w, r)
}

func (h *handler) memberPackages(w http.ResponseWriter, r *http.Request, _ string) error {
	return h.packages(w, r)
}

func (h *handler) listOrders(w http.ResponseWriter, r *http.Request, sc scope) error {
	var f OrderFilter
	if sc.coach != nil {
		f.CoachID = *sc.coach
	}
	list, err := h.svc.PackageOrders(r.Context(), f)
	if err != nil {
		return err
	}
	own, err := h.svc.CoachForUser(r.Context(), sc.user.ID)
	if err != nil {
		return err
	}
	for i, o := range list {
		list[i].CanApprove = o.CoachID == own && o.Status == "open" && o.CoachApprovedAt == nil
	}
	return httpx.OK(w, list)
}

func (h *handler) memberOrders(w http.ResponseWriter, r *http.Request, customerID string) error {
	list, err := h.svc.PackageOrders(r.Context(), OrderFilter{CustomerID: customerID})
	if err != nil {
		return err
	}
	return httpx.OK(w, list)
}

// openNewOrder reads { package_id, coach_id, customer_id } and opens an
// order; customerID and actorID say who is asking.
func (h *handler) openNewOrder(w http.ResponseWriter, r *http.Request, customerID, actorID string) error {
	var body struct {
		CustomerID string `json:"customer_id"`
		PackageID  string `json:"package_id"`
		CoachID    string `json:"coach_id"`
	}
	if err := httpx.DecodeJSON(r, &body); err != nil {
		return err
	}
	if customerID == "" {
		customerID = body.CustomerID
	}
	if !validate.IsUUID(customerID) || !validate.IsUUID(body.PackageID) || !validate.IsUUID(body.CoachID) {
		return httpx.BadRequest("Pilih member, trainer dan paket PT")
	}
	id, err := h.svc.OrderPackage(r.Context(), OrderInput{CustomerID: customerID, PackageID: body.PackageID, CoachID: body.CoachID, ActorID: actorID})
	if err != nil {
		return err
	}
	return created(w, id)
}

func (h *handler) deskOrder(w http.ResponseWriter, r *http.Request, user *auth.User) error {
	return h.openNewOrder(w, r, "", user.ID)
}

func (h *handler) memberOrder(w http.ResponseWriter, r *http.Request, customerID string) error {
	return h.openNewOrder(w, r, customerID, "")
}

// onOrder runs fn on the order in the path and answers with its id.
func onOrder(w http.ResponseWriter, r *http.Request, fn func(id string) error) error {
	id, err := validate.PathUUID(r, "id")
	if err != nil {
		return err
	}
	if err := fn(id); err != nil {
		return err
	}
	return httpx.OK(w, map[string]string{"id": id})
}

func (h *handler) coachApprove(w http.ResponseWriter, r *http.Request, user *auth.User) error {
	return onOrder(w, r, func(id string) error { return h.svc.ApproveAsCoach(r.Context(), id, user.ID) })
}

func (h *handler) memberApprove(w http.ResponseWriter, r *http.Request, customerID string) error {
	return onOrder(w, r, func(id string) error { return h.svc.ApproveAsMember(r.Context(), id, customerID) })
}

func (h *handler) staffCancelOrder(w http.ResponseWriter, r *http.Request, sc scope) error {
	var body struct {
		Reason string `json:"reason"`
	}
	if err := httpx.DecodeJSON(r, &body); err != nil {
		return err
	}
	reason := strings.TrimSpace(body.Reason)
	if n := len([]rune(reason)); n < 3 || n > 300 {
		return httpx.BadRequest("Alasan pembatalan wajib diisi, maksimal 300 huruf")
	}
	return onOrder(w, r, func(id string) error {
		return h.svc.CancelOrder(r.Context(), id, reason, func(o PackageOrder) bool { return sc.allows(o.CoachID) })
	})
}

func (h *handler) memberCancelOrder(w http.ResponseWriter, r *http.Request, customerID string) error {
	return onOrder(w, r, func(id string) error {
		return h.svc.CancelOrder(r.Context(), id, "Dibatalkan member", func(o PackageOrder) bool { return o.CustomerID == customerID })
	})
}

func (h *handler) payOrder(w http.ResponseWriter, r *http.Request, user *auth.User) error {
	id, err := validate.PathUUID(r, "id")
	if err != nil {
		return err
	}
	var pay Payment
	if err := httpx.DecodeJSON(r, &pay); err != nil {
		return err
	}
	pay.VoucherCode = strings.TrimSpace(pay.VoucherCode)
	if !slices.Contains(payMethods, pay.PaymentMethod) {
		return httpx.BadRequest("Pilih metode bayar")
	}
	if pay.DiscountIdr < 0 {
		return httpx.BadRequest("Diskon tidak boleh minus")
	}
	if pay.Note != nil && len([]rune(*pay.Note)) > 300 {
		return httpx.BadRequest("Catatan terlalu panjang")
	}
	purchaseID, err := h.svc.PayOrder(r.Context(), id, user.ID, pay)
	if err != nil {
		return err
	}
	return httpx.OK(w, map[string]string{"purchase_id": purchaseID})
}

func (h *handler) moveOrder(w http.ResponseWriter, r *http.Request, user *auth.User) error {
	var body struct {
		CoachID string `json:"coach_id"`
		Reason  string `json:"reason"`
	}
	if err := httpx.DecodeJSON(r, &body); err != nil {
		return err
	}
	if !validate.IsUUID(body.CoachID) {
		return httpx.BadRequest("Pilih trainer pengganti")
	}
	return onOrder(w, r, func(id string) error { return h.svc.MoveOrder(r.Context(), id, body.CoachID, body.Reason, user.ID) })
}
