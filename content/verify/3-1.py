"""Recompute every worked example in lecture 3-1. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, symbols, expand

x, t = symbols("x t")

# Ex 3-1-1 (p.3): line through (-1,5) and (3,3)
m = R(3 - 5, 3 - (-1))
assert m == R(-2, 4) == R(-1, 2)                       # slope
b = 5 - m * (-1)
assert b == 5 - R(1, 2) == R(9, 2)
M = Matrix([[1, -1, 5], [1, 3, 3]])
assert M.rref()[0] == Matrix([[1, 0, R(9, 2)], [0, 1, R(-1, 2)]])   # (a0, a1) = (9/2, -1/2)
assert all(R(9, 2) + R(-1, 2) * px == py for px, py in [(-1, 5), (3, 3)])

# Ex 3-1-2 (pp.7-9): cubic through (-2,-32), (-1,0), (1,4), (2,36)
pts = [(-2, -32), (-1, 0), (1, 4), (2, 36)]
A = Matrix([[1, px, px**2, px**3, py] for px, py in pts])
assert A == Matrix([[1, -2, 4, -8, -32], [1, -1, 1, -1, 0], [1, 1, 1, 1, 4], [1, 2, 4, 8, 36]])  # p.8
assert A.rref()[0] == Matrix.hstack(Matrix.eye(4), Matrix([2, -3, 0, 5]))                        # p.8
p = 2 - 3 * x + 5 * x**3                                                                         # p.9
assert all(p.subs(x, px) == py for px, py in pts)

# Ex 3-1-3 (pp.11-15): x1 B2S3 + x2 H2O -> x3 H3BO3 + x4 H2S
# rows: B, S, H, O; columns: reactants positive, products negative
C = Matrix([[2, 0, -1, 0], [3, 0, 0, -1], [0, 2, -3, -2], [0, 1, -3, 0]])   # p.14
assert C.rref()[0] == Matrix([[1, 0, 0, R(-1, 3)], [0, 1, 0, -2], [0, 0, 1, R(-2, 3)], [0, 0, 0, 0]])
ns = C.nullspace()
assert len(ns) == 1 and ns[0] == Matrix([R(1, 3), 2, R(2, 3), 1])            # p.15 parametric form
sol = 3 * ns[0]
assert sol == Matrix([1, 6, 2, 3]) and C * sol == Matrix.zeros(4, 1)         # t = 3
assert min(k for k in range(1, 10) if all(e.is_integer for e in k * ns[0])) == 3  # smallest positive integer t
# atom counts in B2S3 + 6 H2O -> 2 H3BO3 + 3 H2S: B, S, H, O
left = [2, 3, 12, 6]; right = [2, 3, 2 * 3 + 3 * 2, 2 * 3]
assert left == right
print("3-1: all checks passed")
