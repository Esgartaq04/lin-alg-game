"""Recompute every worked example in lecture 12-2. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, sqrt, simplify


def proj(y, basis):
    return sum((y.dot(v) / v.dot(v) * v for v in basis), Matrix([0, 0, 0]))


# Ex 12-2-1 (pp. 4-7): closest point on 2x1 + 3x2 - x3 = 0 to (3,4,1)
N = Matrix([[2, 3, -1]])
assert N.rref()[0] == Matrix([[1, R(3, 2), R(-1, 2)]])                    # p.4
b1, b2 = Matrix([R(-3, 2), 1, 0]), Matrix([R(1, 2), 0, 1])
assert N * b1 == Matrix([0]) and N * b2 == Matrix([0])
w1, w2 = 2 * b1, 2 * b2
assert w1 == Matrix([-3, 2, 0]) and w2 == Matrix([1, 0, 2])               # p.5
assert w1.dot(w2) == -3
v1 = w1
assert w2.dot(v1) == -3 and v1.dot(v1) == 13                              # p.6
v2 = w2 - w2.dot(v1) / v1.dot(v1) * v1
assert v2 == Matrix([R(4, 13), R(6, 13), 2]) and v1.dot(v2) == 0
assert 13 * v2 == Matrix([4, 6, 26])
y = Matrix([3, 4, 1])
assert y.dot(v1) / v1.dot(v1) == R(-1, 13)                                # p.7
assert y.dot(v2) == R(62, 13) and v2.dot(v2) == R(728, 169)
assert y.dot(v2) / v2.dot(v2) == R(31, 28)
z = proj(y, [v1, v2])
assert z == Matrix([R(4, 7), R(5, 14), R(31, 14)])
assert N * z == Matrix([0])                                               # p.7 check: z in W
assert z == proj(y, [v1, 13 * v2])                                        # p.6: 13 v2 works too
r = y - z
assert r == Matrix([R(17, 7), R(51, 14), R(-17, 14)])
assert simplify(r.norm() - 17 * sqrt(14) / 14) == 0

# Ex 12-2-2 (p. 8): y - z orthogonal to z, and to all of W
assert [z[i] * r[i] for i in range(3)] == [R(68, 49), R(255, 196), R(-527, 196)]
assert z.dot(r) == 0 and r.dot(v1) == 0 and r.dot(v2) == 0

# Ex 12-2-3 (p. 3, try it yourself): proj_W(y) = y
u1, u2, y3 = Matrix([3, 3, -1]), Matrix([1, -2, -3]), Matrix([3, 12, 7])
assert u1.dot(u2) == 0
assert y3.dot(u1) / u1.dot(u1) == 2 and y3.dot(u2) / u2.dot(u2) == -3
assert proj(y3, [u1, u2]) == y3

print("12-2: all checks passed")
