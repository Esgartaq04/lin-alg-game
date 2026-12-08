"""Recompute every worked example in lecture 6-1. Exits non-zero on any mismatch."""
from sympy import Matrix


def det2(a, b, c, d):
    return a * d - b * c


# Ex 6-1-1 (p. 5): 3x3 determinant by first-row cofactor expansion
A = Matrix([[1, 3, -3], [-3, -5, 2], [-4, 4, -6]])
assert A.minor_submatrix(0, 0) == Matrix([[-5, 2], [4, -6]])
assert A.minor_submatrix(0, 1) == Matrix([[-3, 2], [-4, -6]])          # also ex 6-1-2: A_12
assert A.minor_submatrix(0, 2) == Matrix([[-3, -5], [-4, 4]])
m11, m12, m13 = det2(-5, 2, 4, -6), det2(-3, 2, -4, -6), det2(-3, -5, -4, 4)
assert (m11, m12, m13) == (22, 26, -32)                                 # (30-8), (18-(-8)), (-12-20)
assert 22 - 3 * 26 == -56 and -3 * (-32) == 96
assert 1 * m11 - 3 * m12 + (-3) * m13 == 40 == A.det()

# Ex 6-1-4 (p. 10): vertical-bar notation
assert Matrix([[1, 3], [4, 2]]).det() == -10

# Ex 6-1-3 (pp. 6, 9-11): 4x4 determinant
B = Matrix([[2, -1, -3, 2], [1, 4, 9, 1], [0, 5, 0, 0], [-1, 0, 3, 3]])
B32 = B.minor_submatrix(2, 1)
assert B32 == Matrix([[2, -3, 2], [1, 9, 1], [-1, 3, 3]])
assert (-1) ** (3 + 2) == -1                                            # p.11: the 5 gets a minus sign
assert (det2(9, 1, 3, 3), det2(1, 1, -1, 3), det2(1, 9, -1, 3)) == (24, 4, 12)
assert (2 * 24, 3 * 4, 2 * 12) == (48, 12, 24)
assert 2 * 24 - (-3) * 4 + 2 * 12 == 84 == B32.det()
assert -5 * 84 == -420 == B.det()
# p.7/p.9: all 2n = 8 row/column cofactor expansions give the same answer
for k in range(4):
    assert sum(B[k, j] * B.cofactor(k, j) for j in range(4)) == -420   # row k
    assert sum(B[i, k] * B.cofactor(i, k) for i in range(4)) == -420   # column k
for k in range(3):
    assert sum(A[k, j] * A.cofactor(k, j) for j in range(3)) == 40
    assert sum(A[i, k] * A.cofactor(i, k) for i in range(3)) == 40
# p.9 sign patterns: row 1 (+ - + -), column 2 (- + - +), row 3 (+ - + -)
assert [(-1) ** (1 + j) for j in range(1, 5)] == [1, -1, 1, -1]
assert [(-1) ** (i + 2) for i in range(1, 5)] == [-1, 1, -1, 1]
assert [(-1) ** (3 + j) for j in range(1, 5)] == [1, -1, 1, -1]
# p.11: nonzero determinants, so A and B are invertible
assert A.det() != 0 and B.det() != 0 and A.rank() == 3 and B.rank() == 4

# p.3 property (1): det AB = det A det B (spot check on the lecture's 4x4 with itself and a 3x3 pair)
assert (B * B).det() == B.det() ** 2 and (A * A.T).det() == A.det() * A.T.det()
print("6-1: all checks passed")
