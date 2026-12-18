package domain

import "testing"

func TestPayableCoaches(t *testing.T) {
	coverage := map[string][]string{PersonalOnly: {"pt"}, "pack": {"pt"}}
	ptLot := func(id, coach string, credits int) LotRemainder {
		l := lot(id, credits, 30, "pack")
		l.CoachID = coach
		return LotRemainder{Lot: l, Remaining: credits}
	}
	session := func(coach string) Demand { return Demand{ClassTypeID: "pt", CoachID: coach, Credits: 1} }
	next := Demand{ClassTypeID: "pt", Credits: 1}
	both := []string{"ana", "bima"}
	for _, c := range []struct {
		name    string
		lots    []LotRemainder
		pending []Demand
		want    []string
	}{
		{"credits of one trainer", []LotRemainder{ptLot("a", "ana", 1)}, nil, []string{"ana"}},
		{"credits of no trainer pay for any", []LotRemainder{ptLot("x", "", 1)}, nil, both},
		{"a session uses its own trainer's credits", []LotRemainder{ptLot("a", "ana", 1), ptLot("b", "bima", 1)}, []Demand{session("ana")}, []string{"bima"}},
		{"own credits go before open ones", []LotRemainder{ptLot("x", "", 1), ptLot("a", "ana", 1)}, []Demand{session("ana")}, both},
		{"a substituted session draws the package it was booked on", []LotRemainder{ptLot("a", "ana", 2)}, []Demand{session("bima")}, []string{"ana"}},
		{"and may use it up", []LotRemainder{ptLot("a", "ana", 1)}, []Demand{session("bima")}, []string{}},
		{"no credits", nil, nil, []string{}},
	} {
		t.Run(c.name, func(t *testing.T) { eq(t, PayableCoaches(c.lots, coverage, c.pending, next, both, now), c.want) })
	}
}
