"""Recompute every worked example in lecture 12-1. Exits non-zero on any mismatch."""
from sympy import Matrix, sqrt, eye, simplify, zeros

# Ex 12-1-1 (pp. 4-8): QR factorization of A
A = Matrix([[1, 3, 1], [-2, 6, 4], [-1, 3, 2], [3, -1, 8]])
assert A.rank() == 3                                                    # L.I. columns (p.3 hypothesis)
x1, x2, x3 = A.col(0), A.col(1), A.col(2)
# Gram-Schmidt (output quoted on p.4 from an earlier lecture)
v1 = x1
v2 = x2 - x2.dot(v1) / v1.dot(v1) * v1
v3 = x3 - x3.dot(v1) / v1.dot(v1) * v1 - x3.dot(v2) / v2.dot(v2) * v2
u1, u2, u3 = v1 / v1.norm(), v2 / v2.norm(), v3 / v3.norm()
assert simplify(u1 - Matrix([1, -2, -1, 3]) / sqrt(15)) == zeros(4, 1)  # p.4
assert simplify(u2 - Matrix([2, 2, 1, 1]) / sqrt(10)) == zeros(4, 1)    # p.4
assert simplify(u3 - Matrix([-4, 2, 1, 3]) / sqrt(30)) == zeros(4, 1)   # p.4
Q = Matrix.hstack(u1, u2, u3)                                           # p.5
assert Q.shape == A.shape and simplify(Q.T * Q) == eye(3)               # p.3 (same size as A), p.7 Q^TQ = I_n
R = simplify(Q.T * A)                                                   # p.7-8: R = Q^T A
R_notes = Matrix([[sqrt(15), -sqrt(15), sqrt(15)], [0, 2 * sqrt(10), 2 * sqrt(10)], [0, 0, sqrt(30)]])
assert simplify(R - R_notes) == zeros(3, 3)                             # p.8
assert all(R[i, i] > 0 for i in range(3)) and R.is_upper                # p.3: upper triangular, positive diagonal
assert simplify(Q * R - A) == zeros(4, 3)                               # p.8 boxed A = QR
# p.6: k-th column of R holds the coefficients of x_k in terms of u_1..u_k
assert simplify(x2 - (R[0, 1] * u1 + R[1, 1] * u2)) == zeros(4, 1)
assert simplify(x3 - (R[0, 2] * u1 + R[1, 2] * u2 + R[2, 2] * u3)) == zeros(4, 1)
print("12-1: all checks passed")
