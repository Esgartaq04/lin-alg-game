"""Recompute every worked example in lecture 2-1. Exits non-zero on any mismatch."""
from sympy import Matrix, symbols, linsolve, simplify, zeros, S

s, t = symbols("s t")
x1, x2, x3, x4, x5 = symbols("x1:6")

# Ex 2-1-1 (pp. 5-6): inconsistent system
A = Matrix([[2, -3, 2, 1], [4, -8, 12, 1], [0, 1, -4, 8]])
R, piv = A.rref()
assert R == Matrix([[1, 0, -5, 0], [0, 1, -4, 0], [0, 0, 0, 1]])
assert piv == (0, 1, 3)                                   # pivot in augmented column -> inconsistent
assert linsolve((A[:, :3], A[:, 3]), x1, x2, x3) == S.EmptySet

# Ex 2-1-2 (pp. 7-8): rearrange to standard form, unique solution
A = Matrix([[1, -2, 1, 0], [0, 2, -8, 8], [5, 0, -5, 10]])
eqs = [x1 + x3 - 2 * x2, -8 * x3 + 2 * x2 - 8, 5 * x1 - 10 - 5 * x3]   # original equations, moved to LHS
assert linsolve(eqs, x1, x2, x3) == linsolve((A[:, :3], A[:, 3]), x1, x2, x3)
R, piv = A.rref()
assert R == Matrix([[1, 0, 0, 1], [0, 1, 0, 0], [0, 0, 1, -1]]) and piv == (0, 1, 2)
assert linsolve((A[:, :3], A[:, 3]), x1, x2, x3) == {(1, 0, -1)}

# Ex 2-1-3 (pp. 9-11): one free variable z
A = Matrix([[3, 2, 3, -2, 1], [1, 1, 1, 0, 3], [1, 2, 1, -1, 2]])
R, piv = A.rref()
assert R == Matrix([[1, 0, 1, 0, 1], [0, 1, 0, 0, 2], [0, 0, 0, 1, 3]]) and piv == (0, 1, 3)
sol = Matrix([1 - t, 2, t, 3])
assert simplify(A[:, :4] * sol - A[:, 4]) == zeros(3, 1)          # (1-t, 2, t, 3) solves it for all t
x, y, z, w = symbols("x y z w")
assert linsolve((A[:, :4], A[:, 4]), x, y, z, w) == {(1 - z, 2, z, 3)}

# Ex 2-1-4 (pp. 11-13): two free variables x3 = s, x4 = t
R = Matrix([[1, 0, -1, 2, 0, 5], [0, 1, 0, 3, 0, 0], [0, 0, 0, 0, 1, 1]])
assert R.rref() == (R, (0, 1, 4))                                  # already RREF; x3, x4 free
sol = Matrix([5 + s - 2 * t, -3 * t, s, t, 1])
assert simplify(R[:, :5] * sol - R[:, 5]) == zeros(3, 1)
assert linsolve((R[:, :5], R[:, 5]), x1, x2, x3, x4, x5) == {(5 + x3 - 2 * x4, -3 * x4, x3, x4, 1)}

print("2-1: all checks passed")
