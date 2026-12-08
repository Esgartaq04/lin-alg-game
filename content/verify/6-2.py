"""Recompute every worked example in lecture 6-2. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, eye, zeros

def swap(M, i, j):
    M = M.copy(); M.row_swap(i, j); return M

# Ex 6-2-1 (pp. 2-3): effect of row operations on det A = 40
A = Matrix([[1, 3, -3], [-3, -5, 2], [-4, 4, -6]])
assert A.det() == 40                                                     # p.2 (from 6-1, cofactors)
B1 = A.copy(); B1[2, :] = A[2, :] + 2 * A[1, :]                          # R3 -> R3 + 2R2
assert B1 == Matrix([[1, 3, -3], [-3, -5, 2], [-10, -6, -2]]) and B1.det() == 40
B2 = swap(A, 0, 1)                                                       # R1 <-> R2
assert B2 == Matrix([[-3, -5, 2], [1, 3, -3], [-4, 4, -6]]) and B2.det() == -40
B3 = swap(B2, 1, 2)                                                      # then R2 <-> R3
assert B3 == Matrix([[-3, -5, 2], [-4, 4, -6], [1, 3, -3]]) and B3.det() == 40
B4 = A.copy(); B4[0, :] = 3 * A[0, :]                                    # R1 * 3
assert B4 == Matrix([[3, 9, -9], [-3, -5, 2], [-4, 4, -6]]) and B4.det() == 120

# Ex 6-2-2 (p. 4): det 2A = 2^3 det A = 320, not 2 det A = 80
assert (2 * A).det() == 2**3 * A.det() == 320 and 2 * A.det() == 80
assert 2 * A == Matrix([[2, 6, -6], [-6, -10, 4], [-8, 8, -12]])
# ERROR p.4: A is copied with (2,3)-entry -2 instead of 2 (so 2A shows -4 instead of 4)
A_notes = Matrix([[1, 3, -3], [-3, -5, -2], [-4, 4, -6]])
assert A_notes != A and A_notes.det() == 104 != 40
assert 2 * A_notes == Matrix([[2, 6, -6], [-6, -10, -4], [-8, 8, -12]]) and (2 * A_notes).det() != 320

# Ex 6-2-3 (p. 6): triangular matrices
T1 = Matrix([[1, 2, 3], [0, 4, 5], [0, 0, 6]]); assert T1.is_upper and T1.det() == 24
T2 = Matrix([[3, 0, 0], [6, 3, 0], [9, 6, 3]]); assert T2.is_lower and T2.det() == 27
T3 = Matrix([[1, 2, -2, -3], [0, 1, 5, 6], [0, 0, 0, 7], [0, 0, 0, 9]]); assert T3.is_upper and T3.det() == 0

# Ex 6-2-4 (p. 7): first-column cofactor expansion of T1
assert 1 * Matrix([[4, 5], [0, 6]]).det() - 0 + 0 == 4 * 6 - 0 == 24

# Ex 6-2-5 (pp. 9-10): determinant by row reduction to triangular form
M = Matrix([[1, -1, 2, -2], [-1, 2, 1, 6], [2, 1, 14, 10], [-2, 6, 10, 33]])
S1 = M.copy(); S1[1, :] += M[0, :]; S1[2, :] -= 2 * M[0, :]; S1[3, :] += 2 * M[0, :]
assert S1 == Matrix([[1, -1, 2, -2], [0, 1, 3, 4], [0, 3, 10, 14], [0, 4, 14, 29]])
S2 = S1.copy(); S2[2, :] -= 3 * S1[1, :]; S2[3, :] -= 4 * S1[1, :]
assert S2 == Matrix([[1, -1, 2, -2], [0, 1, 3, 4], [0, 0, 1, 2], [0, 0, 2, 13]])
T = S2.copy(); T[3, :] -= 2 * S2[2, :]
assert T == Matrix([[1, -1, 2, -2], [0, 1, 3, 4], [0, 0, 1, 2], [0, 0, 0, 9]])
assert T.det() == 9 and M.det() == 9                                     # replacements only
# p.10 aside: B ~ T by replacements and scaling a row by 1/3  =>  det T = det B / 3, det B = 27
Bx = T.copy(); Bx[3, :] = 3 * T[3, :]; Bx[1, :] += 5 * Bx[0, :]          # one such B
Tx = Bx.copy(); Tx[1, :] -= 5 * Tx[0, :]; Tx[3, :] = R(1, 3) * Tx[3, :]
assert Tx == T and Tx.det() == R(1, 3) * Bx.det() and Bx.det() == 27

# Ex 6-2-6 (p. 11): two identical rows => det 0
Z = Matrix([[6, 52, 19, 8], [2, -3, 100, 11], [6, 52, 19, 8], [71, -6, -5, 40]])
assert Z.det() == 0
Zr = Z.copy(); Zr[2, :] -= Z[0, :]; assert Zr[2, :] == zeros(1, 4)        # the replacement reason

# Ex 6-2-7 (p. 13): det A = 2 (4x4); B = swap R1,R2; swap R3,R4; new R4 += new R2
A4 = Matrix([[2, 1, 0, 1], [1, 1, 3, 2], [0, 1, 1, 0], [1, 0, 1, 1]])   # any 4x4 with det 2
assert A4.det() == 2
B = swap(swap(A4, 0, 1), 2, 3); B[3, :] += B[1, :]
assert B.det() == (-1) ** 2 * A4.det() == 2
C = Matrix([[1, 0, 0, 0], [4, 1, 0, 0], [5, 6, 2, 0], [7, 10, 20, 2]])
assert C.is_lower and C.det() == 4
assert (3 * B.inv() * C).det() == 3**4 * R(1, 2) * 4 == 162

# Summary properties (p. 12) spot-checked on the matrices above
assert (A * B1).det() == A.det() * B1.det() and eye(5).det() == 1 and A.inv().det() == R(1, A.det())
print("6-2: all checks passed")
