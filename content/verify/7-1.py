"""Recompute every worked example in lecture 7-1. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, pi, zeros

def li(*vs):
    """Pivot test (p. 11): LI iff a pivot in every column."""
    M = Matrix.hstack(*vs)
    return len(M.rref()[1]) == M.cols

def in_span(w, *vs):
    """Span membership (p. 5): no pivot in the augmented column."""
    M = Matrix.hstack(*vs, w)
    return M.cols - 1 not in M.rref()[1]

# Ex 7-1-1 (pp. 3-4)
v1, v2 = Matrix([2, 1, -1]), Matrix([-1, 3, 0])
assert v1 + v2 == Matrix([1, 4, -1]) and v1 - v2 == Matrix([3, -2, -1])
for w in (zeros(3, 1), v1, v2, 6 * v1, 3 * v1 - 5 * v2, R(1, 2) * v1 + R(2, 3) * v2, pi * v2):
    assert in_span(w, v1, v2)

# Ex 7-1-2 (p. 6)
w = Matrix([7, -7, -2])
assert Matrix.hstack(v1, v2, w).rref()[0] == Matrix([[1, 0, 2], [0, 1, -3], [0, 0, 0]])
assert w == 2 * v1 - 3 * v2
w = Matrix([4, 5, 1])
assert Matrix.hstack(v1, v2, w).rref()[0] == Matrix.eye(3) and not in_span(w, v1, v2)

# Ex 7-1-3, 7-1-4, 7-1-5 (pp. 9, 12-14)
v1, v2, v3 = Matrix([1, 2, 3]), Matrix([-1, 1, 2]), Matrix([-1, 7, 12])
assert 2 * v1 + 3 * v2 - v3 == zeros(3, 1)                                   # p.9
C = Matrix.hstack(v1, v2, v3)
assert C.rref() == (Matrix([[1, 0, 2], [0, 1, 3], [0, 0, 0]]), (0, 1))     # p.12: column 3 non-pivot
assert not li(v1, v2, v3)
ns = C.nullspace()
assert len(ns) == 1 and ns[0] == Matrix([-2, -3, 1])                        # p.13
assert -12 * v1 - 18 * v2 + 6 * v3 == zeros(3, 1)                            # p.13, t = 6
assert v3 == 2 * v1 + 3 * v2 and v1 == R(-3, 2) * v2 + R(1, 2) * v3          # p.14

# Ex 7-1-6 (p. 16)
v1, v2, v3 = Matrix([1, 5, -2, 1]), Matrix([1, 6, -3, 4]), Matrix([-1, -4, 1, -1])
assert Matrix.hstack(v1, v2, v3).rref()[0] == Matrix([[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]])
assert li(v1, v2, v3)
assert not in_span(v3, v1, v2) and not in_span(v2, v1, v3) and not in_span(v1, v2, v3)

# Ex 7-1-7 (pp. 19-20)
v1, v2, v3, v4 = Matrix([1, 0, 1]), Matrix([0, 2, 0]), Matrix([2, 3, 4]), Matrix([3, -2, 1])
assert li(v1, v2) and Matrix.hstack(v1, v2).rank() == 2                      # not scalar multiples
assert Matrix.hstack(v1, v2, v3).rref()[0] == Matrix.eye(3) and li(v1, v2, v3)
assert not li(v1, v2, v3, v4)                                                # p > n

# Ex 7-1-8 (pp. 22-23)
A = Matrix([[2, 4, 6, 2, 4], [1, 2, 3, 1, 1], [2, 4, 8, 0, 0], [3, 6, 7, 5, 9]])
Rr = Matrix([[1, 2, 0, 4, 0], [0, 0, 1, -1, 0], [0, 0, 0, 0, 1], [0, 0, 0, 0, 0]])
assert A.rref() == (Rr, (0, 2, 4))
a = [A.col(j) for j in range(5)]
assert li(a[0], a[2], a[4])
assert a[1] == 2 * a[0] and Rr.col(1) == 2 * Rr.col(0)
assert Rr.col(3) == 4 * Rr.col(0) - Rr.col(2) and a[3] == 4 * a[0] - a[2]
assert 4 * a[0] - a[2] - a[3] == zeros(4, 1) and not li(a[0], a[2], a[3])

print("7-1: all checks passed")
