package main

import (
	"fmt"
	"os"
	"slices"
	"strconv"
)

type count struct {
	Key   int
	Value int
}

type countList []count

func doIt(comp func(a, b count) int) int {
	ch, err := Readlines("./input.txt")
	if err != nil {
		fmt.Println("Error reading input:", err)
		os.Exit(1)
	}
	counts := make(map[int]int)

	for line := range ch {
		asInt, _ := strconv.Atoi(line)
		counts[asInt]++
	}
	pl := make(countList, len(counts))
	i := 0
	for k, v := range counts {
		pl[i] = count{k, v}
		i++
	}
	slices.SortFunc(pl, comp)
	return pl[0].Key * pl[1].Key * pl[2].Key
}

func Day01Part1() int {
	return doIt(func(a, b count) int {
		return b.Value - a.Value
	})
}

func Day01Part2() int {
	return doIt(func(a, b count) int {
		return a.Value - b.Value
	})
}
