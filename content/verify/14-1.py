"""Recompute every worked example in lecture 14-1. Exits non-zero on any mismatch."""
from sympy import Matrix, sqrt, symbols, eye, simplify, zeros

lam = symbols("lambda")

# Ex 14-1-1 (pp. 6-8): SVD of A
A = Matrix([[0, 1, 1], [1, 1, 0]])
AtA = A.T * A
assert AtA == Matrix([[1, 1, 0], [1, 2, 1], [0, 1, 1]])                       # p.6
assert simplify((AtA - lam * eye(3)).det() + lam * (lam - 1) * (lam - 3)) == 0  # eigenvalues 3, 1, 0
assert A.rank() == 2                                                           # p.6 margin
S = Matrix([[sqrt(3), 0, 0], [0, 1, 0]])                                       # p.6
assert S.shape == A.shape
v1 = Matrix([1, 2, 1]) / sqrt(6)
v2 = Matrix([-1, 0, 1]) / sqrt(2)
v3 = Matrix([1, -1, 1]) / sqrt(3)
for v, ev in ((v1, 3), (v2, 1), (v3, 0)):
    assert simplify(AtA * v - ev * v) == zeros(3, 1)                           # p.7 eigenvectors
VT = Matrix.vstack(v1.T, v2.T, v3.T)
assert simplify(VT * VT.T) == eye(3)                                           # p.7 orthonormal
assert simplify(A * v1 - Matrix([3, 3]) / sqrt(6)) == zeros(2, 1)              # p.7
assert simplify(A * v2 - Matrix([1, -1]) / sqrt(2)) == zeros(2, 1)
assert simplify(A * v3) == zeros(2, 1)
assert simplify((A * v1).norm() - sqrt(3)) == 0 and simplify((A * v2).norm() - 1) == 0  # ||Av_i|| = sigma_i
u1, u2 = A * v1 / sqrt(3), A * v2 / 1
assert simplify(u1 - Matrix([1, 1]) / sqrt(2)) == zeros(2, 1)
assert simplify(u2 - Matrix([1, -1]) / sqrt(2)) == zeros(2, 1)
U = Matrix.hstack(u1, u2)
assert simplify(U.T * U) == eye(2)                                             # p.8 orthonormal basis of R^2
assert simplify(U * S * VT - A) == zeros(2, 3)                                 # p.8 final SVD
print("14-1: all checks passed")
