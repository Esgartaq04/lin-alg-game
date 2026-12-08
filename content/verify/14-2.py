"""Recompute every worked example in lecture 14-2. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, sqrt, eye, simplify, zeros

h = R(1, 2)

# Ex 14-2-1 (p. 3): SVD of A from 14-1, and its sum-of-rank-one form
A = Matrix([[0, 1, 1], [1, 1, 0]])
U = Matrix([[1, 1], [1, -1]]) / sqrt(2)
S = Matrix([[sqrt(3), 0, 0], [0, 1, 0]])
VT = Matrix([[1 / sqrt(6), 2 / sqrt(6), 1 / sqrt(6)],
             [-1 / sqrt(2), 0, 1 / sqrt(2)],
             [1 / sqrt(3), -1 / sqrt(3), 1 / sqrt(3)]])
assert simplify(U.T * U) == eye(2) and simplify(VT * VT.T) == eye(3)       # U, V orthogonal
assert simplify(U * S * VT) == A
assert A.rank() == 2
assert sorted((A.T * A).eigenvals().keys()) == [0, 1, 3]                   # sigma1 = sqrt3, sigma2 = 1
u1, u2 = U[:, 0], U[:, 1]
v1T, v2T = VT[0, :], VT[1, :]
T1 = simplify(sqrt(3) * u1 * v1T)
T2 = simplify(1 * u2 * v2T)
assert T1 == Matrix([[h, 1, h], [h, 1, h]])                                 # p.3
assert T2 == Matrix([[-h, 0, h], [h, 0, -h]])                               # p.3
assert T1 + T2 == A

# p.4: T1, T2 are rank one (second row a multiple of the first; RREF has a zero second row)
for T in (T1, T2):
    assert T.rank() == 1 and T.rref()[0][1, :] == zeros(1, 3)

# Ex 14-2-2 (pp. 4-5): a rank-one 5x5 matrix as (multipliers)(first row)
B = Matrix([[2, 1, -3, 5, 4], [6, 3, -9, 15, 12], [16, 8, -24, 40, 32],
            [4, 2, -6, 10, 8], [20, 10, -30, 50, 40]])
mult, row = Matrix([1, 3, 8, 2, 10]), Matrix([[2, 1, -3, 5, 4]])
for i, k in enumerate(mult):
    assert B[i, :] == k * row                                               # "3 times", "8 times", ...
assert B.rank() == 1
rr, piv = B.rref()
assert len(piv) == 1 and all(rr[i, :] == zeros(1, 5) for i in range(1, 5))  # one pivot, one nonzero row
assert mult * row == B
assert len(B) == 25 and len(mult) + len(row) == 10                          # 25 entries vs 10

# Ex 14-2-3 (p. 7): 5x6 matrix with singular values 3, 2, 0.1, 0.05, 0, 0.
# Build one such A (any orthogonal U, V work) and check the truncation is entrywise close.
sig = [3, 2, R(1, 10), R(1, 20), 0, 0]
U5 = Matrix(5, 5, lambda i, j: 1 if i == j else 0)
Q = Matrix([[1, 1, 1, 1, 1, 1]]).T
V6 = eye(6) - 2 * Q * Q.T / 6                                               # Householder: orthogonal
assert V6.T * V6 == eye(6)
Sig = zeros(5, 6)
for i in range(5):
    Sig[i, i] = sig[i]
A7 = U5 * Sig * V6.T
assert sorted((A7.T * A7).eigenvals(multiple=True)) == sorted(s**2 for s in sig)
assert A7.rank() == 4                                                       # four nonzero sigmas
full = sum((sig[i] * U5[:, i] * V6[:, i].T for i in range(4)), zeros(5, 6))
approx = sum((sig[i] * U5[:, i] * V6[:, i].T for i in range(2)), zeros(5, 6))
assert full == A7
assert max(abs(x) for x in (A7 - approx)) <= R(1, 10)                       # every entry off by <= 0.1

# Extra (p. 9): storage count. s terms of an M x N matrix cost s(M+N+1) numbers vs MN entries,
# so "keep s close to r/2 terms" is not literally "half the data".
M, N = 3 * 1000, 1500                                                        # a 1000x1500 image as 3m x n
r = min(M, N)
assert (r // 2) * (M + N + 1) > M * N // 2                                   # r/2 terms exceed half the data here

print("14-2: all checks passed")
