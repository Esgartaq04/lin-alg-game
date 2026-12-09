"""Recompute every worked example in lecture 5-2. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, eye


def upper(M): return M.is_square and all(M[i, j] == 0 for i in range(M.rows) for j in range(i))
def lower(M): return M.is_square and upper(M.T)


def replace(M, i, c, j):
    """R_i -> R_i + c R_j (1-indexed rows)."""
    M = M.copy(); M[i - 1, :] = M[i - 1, :] + c * M[j - 1, :]; return M


# Ex 5-2-1 (p. 3): triangular classification
T1 = Matrix([[1, 3, 8], [0, 1, 0], [0, 0, 5]])
T2 = Matrix([[-1, 0, 0, 0], [5, 2, 0, 0], [0, 6, 4, 0], [3, 9, 2, 1]])
T3 = Matrix([[2, 1, 0], [0, 0, 0], [0, 3, 4]])
T4 = Matrix([[4, 0], [0, 6]])
assert upper(T1) and not lower(T1)
assert lower(T2) and not upper(T2)
assert not upper(T3) and not lower(T3)
assert upper(T4) and lower(T4) and T4.is_diagonal()

# Ex 5-2-2 (pp. 6-11): LU factorization by replacement only
A = Matrix([[2, 1, 1, 0], [4, 3, 3, 1], [8, 7, 9, 5], [6, 7, 9, 8]])
M = replace(replace(replace(A, 2, -2, 1), 3, -4, 1), 4, -3, 1)
assert M == Matrix([[2, 1, 1, 0], [0, 1, 1, 1], [0, 3, 5, 5], [0, 4, 6, 8]])     # p.7
M = replace(replace(M, 3, -3, 2), 4, -4, 2)
assert M == Matrix([[2, 1, 1, 0], [0, 1, 1, 1], [0, 0, 2, 2], [0, 0, 2, 4]])     # p.7
U = replace(M, 4, -1, 3)
assert U == Matrix([[2, 1, 1, 0], [0, 1, 1, 1], [0, 0, 2, 2], [0, 0, 0, 2]])     # p.7
assert upper(U) and all(U[k, k] != 0 for k in range(4)) and U != U.rref()[0]  # echelon, not reduced
# p.8-9: (i,j)-entry of L is -c for each R_i + c R_j
ops = [(2, -2, 1), (3, -4, 1), (4, -3, 1), (3, -3, 2), (4, -4, 2), (4, -1, 3)]
L = eye(4)
for i, c, j in ops:
    L[i - 1, j - 1] = -c
assert L == Matrix([[1, 0, 0, 0], [2, 1, 0, 0], [4, 3, 1, 0], [3, 4, 1, 1]])     # p.9
assert lower(L) and all(L[k, k] == 1 for k in range(4))
assert L * U == A                                                                 # p.11

# Ex 5-2-3 (pp. 13-15): solve Ax = b via Ly = b, Ux = y
b = Matrix([1, 5, 15, 17])
y1 = 1; y2 = 5 - 2 * y1; y3 = 15 - 4 * y1 - 3 * y2; y4 = 17 - 3 * y1 - 4 * y2 - y3
y = Matrix([y1, y2, y3, y4])
assert y == Matrix([1, 3, 2, 0]) and L * y == b and L.LUsolve(b) == y            # p.14
x4 = R(0, 2); x3 = R(1, 2) * (2 - 2 * x4); x2 = 3 - x3 - x4; x1 = R(1, 2) * (1 - x2 - x3)
x = Matrix([x1, x2, x3, x4])
assert x == Matrix([-1, 2, 1, 0]) and U * x == y                                  # p.15
assert A * x == b and A.LUsolve(b) == x and A.det() != 0                          # unique solution
print("5-2: all checks passed")
