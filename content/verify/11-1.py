"""Recompute every worked example in lecture 11-1. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, sqrt, symbols, simplify, pi, acos

# Ex 11-1-1 (p.2): transposes
assert Matrix([[1, 3, 2], [-1, 2, 1]]).T == Matrix([[1, -1], [3, 2], [2, 1]])
assert Matrix([[1, 5], [4, 2]]).T == Matrix([[1, 4], [5, 2]])
M = Matrix([[1, 5], [4, 2]]); assert M.det() == M.T.det()               # p.2: det A = det A^T

# Ex 11-1-2 (p.3): length of [2, 5]
assert Matrix([2, 5]).norm() == sqrt(29)

# Ex 11-1-3 (p.5): length and distance in R^3
P, Q = Matrix([-2, 1, 3]), Matrix([1, 5, -1])
v = P
assert v.norm() == sqrt(14) and v.dot(v) == 14
PQ = Q - P
assert PQ == Matrix([3, 4, -4]) and PQ.dot(PQ) == 41 and PQ.norm() == sqrt(41)

# Ex 11-1-4 (p.6): normalize v
u = v / v.norm()
assert simplify(u - Matrix([-2, 1, 3]) / sqrt(14)) == Matrix([0, 0, 0])
assert simplify(u.norm()) == 1

# Ex 11-1-5 (p.9): dot products
u4, v4 = Matrix([-1, 2, -3, 1]), Matrix([2, 3, 4, 0])
assert u4.dot(v4) == -8 and (u4.T * v4)[0] == -8 and u4.dot(u4) == 15
assert u4.dot(v4) == v4.dot(u4)                                          # p.9: commutative

# p.13: Pythagoras <=> u.v = 0 (symbolic, R^2)
a, b, c, d = symbols("a b c d")
U, V = Matrix([a, b]), Matrix([c, d])
assert simplify((U - V).dot(U - V) - (U.dot(U) + V.dot(V)) + 2 * U.dot(V)) == 0
# p.14: u.v = 0 gives theta = pi/2
assert acos(0) == pi / 2

# Ex 11-1-6 (pp.18-20): projection onto L = Span{u}
y, uL = Matrix([2, 3]), Matrix([4, -7])
assert y.dot(uL) == -13 and uL.dot(uL) == 65 and R(-13, 65) == R(-1, 5)
proj = (y.dot(uL) / uL.dot(uL)) * uL
assert proj == Matrix([R(-4, 5), R(7, 5)])                               # (a)
left = y - proj
assert left == Matrix([R(14, 5), R(8, 5)]) and proj + left == y          # (b)
assert left.dot(proj) == 0
# ERROR p.19 (low): notes dot with [4/5, -7/5] = -proj, not proj itself; still 0
assert Matrix([R(4, 5), R(-7, 5)]) == -proj and Matrix([R(4, 5), R(-7, 5)]) != proj
assert left.dot(-proj) == 0
assert left.dot(left) == R(260, 25)                                      # (c)
assert left.norm() == sqrt(260) / 5 == 2 * sqrt(65) / 5
# p.18 warning: distance to L is not the distance to u
assert (y - uL).norm() != left.norm()

print("11-1: all checks passed")
