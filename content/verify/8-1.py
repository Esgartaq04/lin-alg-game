"""Recompute every worked example in lecture 8-1. Exits non-zero on any mismatch."""
from sympy import Matrix, eye

# Ex 8-1-1 (pp. 3-5): v1..v4 in R^4 are dependent; v3 = v1 - 2 v2
v1, v2, v3, v4 = Matrix([0, 1, 1, -1]), Matrix([-1, -1, -2, 2]), Matrix([2, 3, 5, -5]), Matrix([0, 1, 2, -2])
A = Matrix.hstack(v1, v2, v3, v4)
R, piv = A.rref()
assert R == Matrix([[1, 0, 1, 0], [0, 1, -2, 0], [0, 0, 0, 1], [0, 0, 0, 0]])   # p.4
assert piv == (0, 1, 3)                                                          # v3 column has no pivot
assert v3 == v1 - 2 * v2                                                         # p.4
assert v1 - 2 * v2 - v3 + 0 * v4 == Matrix.zeros(4, 1)                           # p.4 dependence relation
assert A.rank() == 3                                                             # p.5: span is 3-dimensional

# Ex 8-1-2 (pp. 6-8): extend {v1, v2, v4} to a basis of R^4 (Method 2)
B = Matrix.hstack(v1, v2, v4, eye(4))
R, piv = B.rref()
assert R == Matrix([[1, 0, 0, 0, 2, 0, 1],
                    [0, 1, 0, -1, 0, 0, 0],
                    [0, 0, 1, -1, -1, 0, -1],
                    [0, 0, 0, 0, 0, 1, 1]])                                      # p.8
assert piv == (0, 1, 2, 5)                                                       # last pivot from e3
e3 = eye(4)[:, 2]
assert Matrix.hstack(v1, v2, v4, e3).rank() == 4                                 # basis for R^4
assert Matrix.hstack(v1, v2, v4).rank() == 3                                     # but v1, v2, v4 alone are not

# Ex 8-1-3 (p. 9): {v1, v2, v3} is a basis for R^3
w1, w2, w3 = Matrix([1, -1, 2]), Matrix([2, 0, -1]), Matrix([1, 3, 2])
C = Matrix.hstack(w1, w2, w3)
assert C.rref()[0] == eye(3)

# Ex 8-1-4 (p. 12): coordinates of w = (0, -2, 15) in Basis 1 and in the standard basis
w = Matrix([0, -2, 15])
assert Matrix.hstack(C, w).rref()[0] == Matrix([[1, 0, 0, 5], [0, 1, 0, -3], [0, 0, 1, 1]])
assert 5 * w1 - 3 * w2 + w3 == w
assert C.solve(w) == Matrix([5, -3, 1])
assert eye(3).solve(w) == Matrix([0, -2, 15])
print("8-1: all checks passed")
