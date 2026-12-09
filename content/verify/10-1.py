"""Recompute every worked example in lecture 10-1. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, symbols, eye, diag, expand, factor

lam = symbols("lambda")

# Ex 10-1-1 (pp. 3, 7): A = [[5,-4],[2,-1]], eigenvalues 1 and 3, eigenvectors (1,1) and (2,1)
A = Matrix([[5, -4], [2, -1]])
v1, v3 = Matrix([1, 1]), Matrix([2, 1])
assert A * v1 == v1 and A * v3 == 3 * v3
assert Matrix.hstack(v1, v3).rank() == 2                                 # L.I.
P = Matrix.hstack(v1, v3)
assert P * diag(1, 3) * P.inv() == A                                     # p.7: A = P D P^-1

# Ex 10-1-2 (pp. 8-9): hypothetical 3x3 with eigenvalues -1, 2, 6 and given eigenvectors
P = Matrix([[2, 0, 1], [-1, 4, 1], [3, 1, 1]])
assert P.det() != 0                                                      # eigenvectors L.I.
D = diag(-1, 2, 6)
A2 = P * D * P.inv()                                                     # the A this data defines
for i, l in enumerate([-1, 2, 6]):
    assert A2 * P[:, i] == l * P[:, i]
# p.9: rearranged D and P give the same A
P_b = Matrix([[1, 2, 0], [1, -1, 4], [1, 3, 1]])
assert P_b * diag(6, -1, 2) * P_b.inv() == A2
# p.9: first column scaled by 4 gives the same A
P_c = Matrix([[8, 0, 1], [-4, 4, 1], [12, 1, 1]])
assert P_c[:, 0] == 4 * P[:, 0] and P_c * D * P_c.inv() == A2

# Ex 10-1-3 (pp. 10-11): diagonalize A = [[7,2],[-4,1]]
A = Matrix([[7, 2], [-4, 1]])
cp = (A - lam * eye(2)).det()
assert expand(cp - ((7 - lam) * (1 - lam) + 8)) == 0
assert expand(cp - (lam**2 - 8 * lam + 15)) == 0
assert expand(cp - (lam - 3) * (lam - 5)) == 0
assert A - 3 * eye(2) == Matrix([[4, 2], [-4, -2]])
assert (A - 3 * eye(2)).rref()[0] == Matrix([[1, R(1, 2)], [0, 0]])
assert A - 5 * eye(2) == Matrix([[2, 2], [-4, -4]])
assert (A - 5 * eye(2)).rref()[0] == Matrix([[1, 1], [0, 0]])
P, D = Matrix([[-1, -1], [2, 1]]), diag(3, 5)
assert A * P[:, 0] == 3 * P[:, 0] and A * P[:, 1] == 5 * P[:, 1]
assert P.inv() == Matrix([[1, 1], [-2, -1]])                             # p.11 boxed
assert P * D * P.inv() == A
# p.11: swap order / scale columns -> same product
Ps = Matrix([[-1, -1], [1, 2]])
assert Ps * diag(5, 3) * Ps.inv() == A
Pm = Matrix([[3, -1], [-6, 1]])
assert Pm * D * Pm.inv() == A

# Ex 10-1-4 (p. 12): [[1,1],[0,1]] not diagonalizable; I is
A = Matrix([[1, 1], [0, 1]])
assert factor((A - lam * eye(2)).det()) == (lam - 1) ** 2
assert (A - eye(2)).rref()[0] == Matrix([[0, 1], [0, 0]])
assert len((A - eye(2)).nullspace()) == 1 and (A - eye(2)).nullspace()[0] == Matrix([1, 0])
assert not A.is_diagonalizable()
assert len((eye(2) - eye(2)).nullspace()) == 2 and eye(2).is_diagonalizable()

# Ex 10-1-5 (pp. 14-17): A = [[2,2,-1],[1,3,-1],[-1,-2,2]] diagonalizable
A = Matrix([[2, 2, -1], [1, 3, -1], [-1, -2, 2]])
cp = (A - lam * eye(3)).det()
step = (2 - lam) * ((3 - lam) * (2 - lam) - 2) - 2 * ((2 - lam) - 1) - (-2 + (3 - lam))
assert expand(cp - step) == 0                                            # p.14 cofactor line
assert expand(cp - ((2 - lam) ** 2 * (3 - lam) - 2 * (2 - lam) - 3 * (1 - lam))) == 0
assert expand(cp - (-lam**3 + 7 * lam**2 - 11 * lam + 5)) == 0
assert expand(cp - (5 - lam) * (1 - lam) ** 2) == 0
assert A - eye(3) == Matrix([[1, 2, -1], [1, 2, -1], [-1, -2, 1]])
assert (A - eye(3)).rref()[0] == Matrix([[1, 2, -1], [0, 0, 0], [0, 0, 0]])
b1, b2 = Matrix([-2, 1, 0]), Matrix([1, 0, 1])
assert A * b1 == b1 and A * b2 == b2
assert A - 5 * eye(3) == Matrix([[-3, 2, -1], [1, -2, -1], [-1, -2, -3]])
assert (A - 5 * eye(3)).rref()[0] == Matrix([[1, 0, 1], [0, 1, 1], [0, 0, 0]])
b5 = Matrix([-1, -1, 1])
assert A * b5 == 5 * b5
P, D = Matrix.hstack(b1, b2, b5), diag(1, 1, 5)
assert P == Matrix([[-2, 1, -1], [1, 0, -1], [0, 1, 1]])
assert P.inv() == Matrix([[R(-1, 4), R(1, 2), R(1, 4)], [R(1, 4), R(1, 2), R(3, 4)], [R(-1, 4), R(-1, 2), R(1, 4)]])  # p.17
assert P * D * P.inv() == A

# Ex 10-1-6 (pp. 18-19): B = [[3,1,-1],[2,2,-1],[2,2,0]] not diagonalizable
B = Matrix([[3, 1, -1], [2, 2, -1], [2, 2, 0]])
cp = (B - lam * eye(3)).det()
step = (3 - lam) * (-lam * (2 - lam) + 2) - (-2 * lam + 2) - (4 - 2 * (2 - lam))
assert expand(cp - step) == 0                                            # p.18 cofactor line
assert expand(cp - (-lam**3 + 5 * lam**2 - 8 * lam + 4)) == 0
assert expand(cp - (1 - lam) * (2 - lam) ** 2) == 0
assert B - 2 * eye(3) == Matrix([[1, 1, -1], [2, 0, -1], [2, 2, -2]])
assert (B - 2 * eye(3)).rref()[0] == Matrix([[1, 0, R(-1, 2)], [0, 1, R(-1, 2)], [0, 0, 0]])
ns = (B - 2 * eye(3)).nullspace()
assert len(ns) == 1 and B * Matrix([1, 1, 2]) == 2 * Matrix([1, 1, 2])
assert len((B - eye(3)).nullspace()) == 1
assert not B.is_diagonalizable()

# Ex 10-1-7 (pp. 23-24): A^200 for A = [[7,2],[-4,1]]
A = Matrix([[7, 2], [-4, 1]])
P, Pinv = Matrix([[-1, -1], [2, 1]]), Matrix([[1, 1], [-2, -1]])
t, f = R(3) ** 200, R(5) ** 200
D200 = diag(3, 5) ** 200
assert D200 == diag(t, f)                                                # diagonal shortcut
assert P * D200 == Matrix([[-t, -f], [2 * t, f]])
A200 = A ** 200
assert P * D200 * Pinv == A200
assert A200 == Matrix([[2 * f - t, f - t], [2 * (t - f), 2 * t - f]])    # p.24 boxed
assert A200 != Matrix([[7**200, 2**200], [(-4)**200, 1]])               # p.23 warning
# p.24: different P / D order gives same A^200
Ps = Matrix([[-1, -1], [1, 2]])
assert Ps * diag(5, 3) ** 200 * Ps.inv() == A200

print("10-1: all checks passed")
