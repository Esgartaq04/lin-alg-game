"""Recompute every worked example in lecture 7-2. Exits non-zero on any mismatch."""
from sympy import Matrix, symbols, eye, simplify, zeros

c, d = symbols("c d")

# Ex 7-2-1 (p.3): right half-plane x >= 0 is not a subspace
in_half = lambda v: v[0] >= 0
assert in_half(Matrix([1, 3])) and in_half(Matrix([1, -3])) and not in_half(Matrix([-1, 3]))
assert -2 * Matrix([1, 3]) == Matrix([-2, -6]) and not in_half(Matrix([-2, -6]))   # escapes by scaling
assert in_half(zeros(2, 1)) and in_half(Matrix([1, 3]) + Matrix([1, -3]))         # (1) and (2) hold

# Ex 7-2-2 (pp.4-6): V = {[2c, 3c]} = Span{[2, 3]} is a subspace
b = Matrix([2, 3])
def in_line(v):  # v is a multiple of [2,3] iff det[b v] = 0
    return Matrix.hstack(b, v).det() == 0
for v, k in [(Matrix([2, 3]), 1), (Matrix([18, 27]), 9), (Matrix([-4, -6]), -2)]:
    assert v == k * b and in_line(v)
assert not in_line(Matrix([8, 10])) and not in_line(Matrix([-3, 3]))
assert 0 * b == zeros(2, 1)                                                        # (1), c = 0
assert simplify(c * b + d * b - (c + d) * b) == zeros(2, 1)                        # (2), scalar c+d
assert simplify(c * (d * b) - (c * d) * b) == zeros(2, 1)                          # (3), scalar cd

# Ex 7-2-3 (p.8): standard basis of R^3
E = Matrix.hstack(*[eye(3)[:, i] for i in range(3)])
assert E == eye(3) and E.rref()[1] == (0, 1, 2) and E.rank() == 3

# Ex 7-2-4 (p.12): three vectors in R^3 that are not a basis
v1, v2, v3 = Matrix([1, -1, 2]), Matrix([0, 2, 1]), Matrix([1, -5, 0])
M = Matrix.hstack(v1, v2, v3)
R, piv = M.rref()
assert R == Matrix([[1, 0, 1], [0, 1, -2], [0, 0, 0]]) and piv == (0, 1)
assert v3 == v1 - 2 * v2

print("7-2: all checks passed")
