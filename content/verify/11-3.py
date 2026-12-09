"""Recompute every worked example in lecture 11-3. Exits non-zero on any mismatch."""
from sympy import Matrix, sqrt, eye, simplify, zeros

# Ex 11-3-1 (pp. 5-8): Gram-Schmidt on x1, x2, x3 in R^4
x1, x2, x3 = Matrix([1, -2, -1, 3]), Matrix([3, 6, 3, -1]), Matrix([1, 4, 2, 8])
assert x1.dot(x2) == -15                                                  # p.5: not orthogonal
X = Matrix.hstack(x1, x2, x3)
assert X.rref()[0] == Matrix([[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]])  # p.6: pivot in every column
v1 = x1
assert x2.dot(v1) == -15 and v1.dot(v1) == 15                             # p.7: -15/15 = -1
v2 = x2 - x2.dot(v1) / v1.dot(v1) * v1
assert v2 == Matrix([4, 4, 2, 2]) and v2.dot(v1) == 0
assert x3.dot(v1) == 15 and x3.dot(v2) == 40 and v2.dot(v2) == 40         # p.7: 15/15 = 1, 40/40 = 1
v3 = x3 - x3.dot(v1) / v1.dot(v1) * v1 - x3.dot(v2) / v2.dot(v2) * v2
assert v3 == x3 - v1 - v2 == Matrix([-4, 2, 1, 3])
assert v3.dot(v1) == 0 and v3.dot(v2) == 0
V = Matrix.hstack(v1, v2, v3)
assert V.rank() == 3 and Matrix.hstack(X, V).rank() == 3                  # p.8: same 3-dim span

# Ex 11-3-2 (p. 9): normalize
assert v1.norm() == sqrt(15) and v2.norm() == sqrt(40) == 2 * sqrt(10) and v3.norm() == sqrt(30)
assert 4 / (2 * sqrt(10)) == 2 / sqrt(10)
u1, u2, u3 = v1 / sqrt(15), v2 / (2 * sqrt(10)), v3 / sqrt(30)
assert simplify(u2 - Matrix([2, 2, 1, 1]) / sqrt(10)) == zeros(4, 1)
U = Matrix.hstack(u1, u2, u3)
assert simplify(U.T * U) == eye(3)

print("11-3: all checks passed")
