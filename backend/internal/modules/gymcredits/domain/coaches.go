package domain

import (
	"slices"
	"time"
)

// Lots by how they pay for a session with a trainer: the trainer's own lots
// first, then lots of no trainer, then another trainer's.
const (
	ownLot = iota
	anyCoachLot
	otherCoachLot
)

func coachRank(lot Lot, coachID string) int {
	switch lot.CoachID {
	case coachID:
		return ownLot
	case "":
		return anyCoachLot
	}
	return otherCoachLot
}

// PayableCoaches returns the coachIDs whose session (next) the lots can pay
// for after the pending sessions drew theirs. Pending sessions draw in the
// order a deduction does, so one whose trainer was substituted, or whose
// package moved to another trainer, still takes its credits. The new session
// may only use lots of its own trainer or of none.
func PayableCoaches(remainders []LotRemainder, coverage map[string][]string, pending []Demand, next Demand, coachIDs []string, now time.Time) []string {
	left := slices.Clone(remainders)
	need := slices.Clone(pending)
	for rank := ownLot; rank <= otherCoachLot; rank++ {
		for i := range need {
			for _, u := range usableLots(left, coverage, need[i].ClassTypeID, need[i].CoachID, now) {
				if coachRank(u.Lot, need[i].CoachID) != rank {
					continue
				}
				j := slices.IndexFunc(left, func(r LotRemainder) bool { return r.Lot.ID == u.Lot.ID })
				take := min(left[j].Remaining, need[i].Credits)
				left[j].Remaining -= take
				need[i].Credits -= take
			}
		}
	}
	out := []string{}
	for _, id := range coachIDs {
		usable := 0
		for _, u := range usableLots(left, coverage, next.ClassTypeID, id, now) {
			if coachRank(u.Lot, id) != otherCoachLot {
				usable += u.Remaining
			}
		}
		if usable >= next.Credits {
			out = append(out, id)
		}
	}
	return out
}
