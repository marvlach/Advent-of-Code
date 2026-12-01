import { readLines } from "./utils";

type Point = { row: number; col: number };
type LineSegment = { p1: Point; p2: Point; type: "H" | "V" };
type Boundaries = { minRow: number; maxRow: number; minCol: number; maxCol: number };

async function processFile(filePath: string = "input.txt") {
  const points: Point[] = [];
  let minRow = Infinity;
  let maxRow = -Infinity;
  let minCol = Infinity;
  let maxCol = -Infinity;
  for await (const line of readLines(filePath)) {
    const [col, row] = line.trim().split(",").map(Number);
    if (row < minRow) minRow = row;
    if (row > maxRow) maxRow = row;
    if (col < minCol) minCol = col;
    if (col > maxCol) maxCol = col;
    points.push({ row, col });
  }
  const boundaries = { minRow, maxRow, minCol, maxCol };
  return { points, boundaries };
}

function lineSegmentsFromPoints(points: Point[]): LineSegment[] {
  const segments: LineSegment[] = [];
  for (let i = 1; i < points.length; i++) {
    segments.push({ p1: points[i - 1], p2: points[i], type: points[i - 1].row === points[i].row ? "H" : "V" });
  }
  segments.push({
    p1: points[points.length - 1],
    p2: points[0],
    type: points[points.length - 1].row === points[0].row ? "H" : "V",
  });
  return segments;
}

function area(p1: Point, p2: Point): number {
  return (Math.abs(p1.row - p2.row) + 1) * (Math.abs(p1.col - p2.col) + 1);
}

function corners(p1: Point, p2: Point): Point[] {
  return [
    { row: p1.row, col: p1.col },
    { row: p2.row, col: p2.col },
    { row: p1.row, col: p2.col },
    { row: p2.row, col: p1.col },
  ];
}

function pointLiesOnSegment(pt: Point, seg: LineSegment): boolean {
  const { p1, p2 } = seg;
  const minRow = Math.min(p1.row, p2.row);
  const maxRow = Math.max(p1.row, p2.row);
  const minCol = Math.min(p1.col, p2.col);
  const maxCol = Math.max(p1.col, p2.col);
  return pt.row >= minRow && pt.row <= maxRow && pt.col >= minCol && pt.col <= maxCol;
}

function segmentsIntersect(seg1: LineSegment, seg2: LineSegment): boolean {
  // Assumes one segment is horizontal and the other vertical.
  const hSeg = seg1.type === "H" ? seg1 : seg2;
  const vSeg = seg1.type === "V" ? seg1 : seg2;

  const hRow = hSeg.p1.row;
  const hMinCol = Math.min(hSeg.p1.col, hSeg.p2.col);
  const hMaxCol = Math.max(hSeg.p1.col, hSeg.p2.col);

  const vCol = vSeg.p1.col;
  const vMinRow = Math.min(vSeg.p1.row, vSeg.p2.row);
  const vMaxRow = Math.max(vSeg.p1.row, vSeg.p2.row);

  // Inclusive checks so touching endpoints count as intersections
  return vCol >= hMinCol && vCol <= hMaxCol && hRow >= vMinRow && hRow <= vMaxRow;
}

function pointWithinPolygon(
  p: Point,
  segments: LineSegment[],
  boundaries: Boundaries,
  memo: Map<string, boolean>
): boolean {
  if (memo.has(`${p.row}_${p.col}`)) {
    return memo.get(`${p.row}_${p.col}`)!;
  }
  const pointLiesOnAnyPolygonSegment = segments.some((seg) => pointLiesOnSegment(p, seg));
  if (pointLiesOnAnyPolygonSegment) {
    // console.log("   Point lies on polygon segment:", p);
    memo.set(`${p.row}_${p.col}`, true);
    return true;
  }
  let upIntersections = 0;
  let downIntersections = 0;
  const beamUp: LineSegment = { p1: p, p2: { row: boundaries.minRow - 2, col: p.col }, type: "V" };
  const beamDown: LineSegment = { p1: p, p2: { row: boundaries.maxRow + 2, col: p.col }, type: "V" };
  for (const seg of segments) {
    if (seg.type === "H") {
      if (segmentsIntersect(beamUp, seg)) {
        upIntersections++;
      }
      if (segmentsIntersect(beamDown, seg)) {
        downIntersections++;
      }
    }
  }
  // console.log(`   Point `, p, `- Up intersections: ${upIntersections}, Down intersections: ${downIntersections}`);
  memo.set(`${p.row}_${p.col}`, upIntersections % 2 === 1 && downIntersections % 2 === 1);
  return upIntersections % 2 === 1 && downIntersections % 2 === 1;
}

function pointWithinPolygon2(
  p: Point,
  segments: LineSegment[],
  boundaries: Boundaries,
  memo: Map<string, boolean>
): boolean {
  if (memo.has(`${p.row}_${p.col}`)) {
    return memo.get(`${p.row}_${p.col}`)!;
  }
  const pointLiesOnAnyPolygonSegment = segments.some((seg) => pointLiesOnSegment(p, seg));
  if (pointLiesOnAnyPolygonSegment) {
    // console.log("   Point lies on polygon segment:", p);
    memo.set(`${p.row}_${p.col}`, true);
    return true;
  }
  const horizontalSegments = segments.filter((seg) => seg.type === "H");
  const verticalSegments = segments.filter((seg) => seg.type === "V");

  let intersections = 0;
  let isIn = false;
  let pointIsWithinPolygon = false;
  for (let beamRow = boundaries.minRow - 1; beamRow <= boundaries.maxRow + 1; beamRow++) {
    const currBeamPoint: Point = { row: beamRow - 1, col: p.col };
    const nextBeamPoint: Point = { row: beamRow, col: p.col };
    const currLiesOnHorizontal = horizontalSegments.some((seg) => pointLiesOnSegment(currBeamPoint, seg));
    const nextLiesOnVertical = verticalSegments.some((seg) => pointLiesOnSegment(nextBeamPoint, seg));
    if (currLiesOnHorizontal && !nextLiesOnVertical) {
      isIn = !isIn;
    }
    if (currLiesOnHorizontal && nextLiesOnVertical) {
    }
    if (currBeamPoint.row === p.row) {
      pointIsWithinPolygon = isIn;
    }
  }
  // console.log(`   Point `, p, `- intersections: ${intersections}`);
  memo.set(`${p.row}_${p.col}`, pointIsWithinPolygon);
  return pointIsWithinPolygon;
}

/**
 * Checks if a given point lies within a polygon defined by a list of sequential line segments
 * using the Ray Casting algorithm (Even-Odd Rule).
 *
 * @param point The test point.
 * @param polygon The list of LineSegments forming the polygon.
 * @returns true if the point is inside or on the boundary of the polygon, false otherwise.
 */
function pointWithinPolygon3(point: Point, polygon: LineSegment[]): boolean {
  let intersections = 0;
  const x = point.col;
  const y = point.row;

  for (const segment of polygon) {
    let p1 = segment.p1;
    let p2 = segment.p2;

    // Ensure p1 is the point with the lower row (y) coordinate for consistent handling
    if (p1.row > p2.row) {
      [p1, p2] = [p2, p1];
    }

    // --- 1. Check if the point is exactly on the edge (Boundary Check) ---
    // A point (x, y) is on the segment [(x1, y1), (x2, y2)] if:
    // a) It is collinear: (y - y1) * (x2 - x1) == (y2 - y1) * (x - x1)
    // b) It is within the bounding box: min(x1, x2) <= x <= max(x1, x2) AND min(y1, y2) <= y <= max(y1, y2)

    // This polygon is made of alternating H/V segments, which simplifies the collinearity check:

    // Vertical Segment (x1 == x2):
    if (p1.col === p2.col) {
      // V-segment
      if (p1.col === x && y >= p1.row && y <= p2.row) {
        return true;
      }
    }
    // Horizontal Segment (y1 == y2):
    else if (p1.row === p2.row) {
      // H-segment
      // Ensure p1 has the smaller col (x) for boundary check
      let hP1 = p1;
      let hP2 = p2;
      if (hP1.col > hP2.col) {
        [hP1, hP2] = [hP2, hP1];
      }

      if (p1.row === y && x >= hP1.col && x <= hP2.col) {
        return true;
      }
    }

    // --- 2. Ray Intersection Check (Even-Odd Rule) ---

    // The point is definitely NOT on the segment if the segment is completely above or below the ray
    // (y is outside the segment's y-range, or y is the same as both endpoints - handled by boundary check)
    if (y < p1.row || y >= p2.row) {
      continue; // The ray does not cross this segment's y-range.
    }

    // Only need to check for non-horizontal segments here.
    // Horizontal segments (where p1.row == p2.row) are handled by the boundary check and are *not* counted
    // for intersection because the ray lies on them.
    // However, since we re-ordered p1 and p2 such that p1.row <= p2.row, and we are skipping when y >= p2.row,
    // the only way to have a horizontal line is if p1.row == p2.row, which means y < p1.row is true,
    // and we will skip all horizontal lines correctly.

    // Calculate the x-coordinate of the intersection point ($x_{intersect}$)
    // Intersection formula (from line equation): $x_{intersect} = x_1 + (y - y_1) * (x_2 - x_1) / (y_2 - y_1)$
    const x_intersect = p1.col + ((y - p1.row) * (p2.col - p1.col)) / (p2.row - p1.row);

    // Check if the intersection point is to the right of the test point (x)
    if (x_intersect > x) {
      intersections++;
    }
  }

  // The point is inside if the number of intersections is odd
  return intersections % 2 === 1;
}

function pointWithinPolygon4(
  p: Point,
  segments: LineSegment[],
  boundaries: Boundaries,
  memo: Map<string, boolean>
): boolean {
  const key = `${p.row}_${p.col}`;
  if (memo.has(key)) return memo.get(key)!;

  // If point lies exactly on any polygon segment -> consider inside
  if (segments.some((seg) => pointLiesOnSegment(p, seg))) {
    memo.set(key, true);
    return true;
  }

  // Cast a horizontal ray to the right and count intersections with vertical segments.
  // Use half-open interval [minRow, maxRow) on vertical segments to ensure vertices
  // are counted exactly once and avoid double-counting edge cases (C vs S shapes).
  let intersections = 0;
  for (const seg of segments) {
    if (seg.type !== "V") continue;
    const vCol = seg.p1.col;
    if (vCol <= p.col) continue; // only consider vertical edges strictly to the right

    const vMinRow = Math.min(seg.p1.row, seg.p2.row);
    const vMaxRow = Math.max(seg.p1.row, seg.p2.row);
    // half-open: include lower endpoint, exclude upper endpoint
    if (p.row >= vMinRow && p.row < vMaxRow) intersections++;
  }

  const isInside = intersections % 2 === 1;
  memo.set(key, isInside);
  return isInside;
}

function isValidRectagle(
  p1: Point,
  p2: Point,
  segments: LineSegment[],
  boundaries: Boundaries,
  memo: Map<string, boolean>
): boolean {
  const rectCorners = corners(p1, p2);
  // console.log("Checking rectangle corners:", rectCorners);
  for (const corner of rectCorners) {
    const cornerWithinPolygon = pointWithinPolygon4(corner, segments, boundaries, memo);
    // console.log("   Corner", corner, "within polygon?", cornerWithinPolygon);
    if (!cornerWithinPolygon) {
      return false;
    }
  }
  return true;
}

async function part1() {
  const { points } = await processFile("input.txt");
  let maxArea = 0;
  let maxAreaP1: Point | undefined = undefined;
  let maxAreaP2: Point | undefined = undefined;
  for (const p1 of points) {
    for (const p2 of points) {
      if (p1 !== p2) {
        const areaVal = area(p1, p2);
        if (areaVal > maxArea) {
          maxArea = areaVal;
          maxAreaP1 = p1;
          maxAreaP2 = p2;
        }
      }
    }
  }
  return maxArea;
}

async function part2() {
  const { points, boundaries } = await processFile("input.txt");
  const lines = lineSegmentsFromPoints(points);
  // console.log(points);
  // console.log(lines);
  let maxArea = 0;
  let maxAreaP1: Point | undefined = undefined;
  let maxAreaP2: Point | undefined = undefined;
  const memo = new Map<string, boolean>();
  for (const p1 of points) {
    for (const p2 of points) {
      if (p1 !== p2 && isValidRectagle(p1, p2, lines, boundaries, memo)) {
        const areaVal = area(p1, p2);
        if (areaVal > maxArea) {
          maxArea = areaVal;
          maxAreaP1 = p1;
          maxAreaP2 = p2;
        }
      }
    }
  }
  return maxArea;
}

// part1().then((res) => // console.log("Part 1:", res)); // 4776100539
part2().then((res) => console.log("Part 2:", res)); //

/*  
..............
.......#XXX#..
.......XXXXX..
..#XXXX#XXXX..
..XXXXXXXXXX..
..#XXXXXX#XX..
.........XXX..
.........#X#..
..............
*/
