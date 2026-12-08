"""Recompute every worked example in lecture 9-1. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, I, symbols, eye, expand, factor, roots

lam = symbols("lambda")

# Ex 9-1-1 (p.4): i is a (complex) eigenvalue of a real matrix
C = Matrix([[0, -1], [1, 0]])
assert expand((C - lam * eye(2)).det()) == lam**2 + 1
assert roots(lam**2 + 1, lam) == {I: 1, -I: 1}
x = Matrix([1, -I]); assert C * x == I * x                    # one complex-entry eigenvector (not given in notes)

# Ex 9-1-2 (pp.6-7): which of u, v, w are eigenvectors of A
A = Matrix([[5, -4], [2, -1]])
u, v = Matrix([1, 3]), Matrix([2, 1])
assert A * u == Matrix([-7, -1]) and Matrix.hstack(A * u, u).rank() == 2    # not a multiple of u
assert A * v == Matrix([6, 3]) == 3 * v                                    # 3-eigenvector
assert Matrix([2, -1, 1]).shape[0] != A.shape[1]                          # Aw undefined (wrong size)

# Ex 9-1-3 (pp.8-14): all eigenvalues/eigenvectors of A
cp = (A - lam * eye(2)).det()
assert expand(cp - ((5 - lam) * (-1 - lam) + 8)) == 0                      # p.11
assert expand(cp) == lam**2 - 4 * lam + 3 and factor(cp) == (lam - 3) * (lam - 1)
assert roots(cp, lam) == {1: 1, 3: 1}
assert A - eye(2) == Matrix([[4, -4], [2, -2]]) and (A - eye(2)).rref()[0] == Matrix([[1, -1], [0, 0]])   # p.12
assert (A - 3 * eye(2)) == Matrix([[2, -4], [2, -4]]) and (A - 3 * eye(2)).rref()[0] == Matrix([[1, -2], [0, 0]])  # p.13
assert (A - eye(2)).nullspace() == [Matrix([1, 1])] and (A - 3 * eye(2)).nullspace() == [Matrix([2, 1])]
assert A * Matrix([1, 1]) == Matrix([1, 1])

# Ex 9-1-4 (p.15): eigen-components of (8,5)
b1, b2 = Matrix([1, 1]), Matrix([2, 1])
assert Matrix.hstack(b1, b2).rank() == 2                                   # basis of R^2
assert 2 * b1 + 3 * b2 == Matrix([8, 5])
assert 3 * (A * b2) == 3 * Matrix([6, 3])
assert 2 * b1 + 3 * Matrix([6, 3]) == Matrix([20, 11]) == A * Matrix([8, 5])

# Ex 9-1-5 (pp.19-21): the 4-eigenspace of a 3x3 matrix
B = Matrix([[1, -3, 3], [3, -5, 3], [6, -6, 4]])
assert (B - lam * eye(3)).det().subs(lam, 4) == 0                          # 4 really is an eigenvalue
assert B - 4 * eye(3) == Matrix([[-3, -3, 3], [3, -9, 3], [6, -6, 0]])
assert (B - 4 * eye(3)).rref()[0] == Matrix([[1, 0, R(-1, 2)], [0, 1, R(-1, 2)], [0, 0, 0]])
ns = (B - 4 * eye(3)).nullspace()
assert len(ns) == 1 and ns[0] == Matrix([R(1, 2), R(1, 2), 1])             # dimension 1
assert B * Matrix([1, 1, 2]) == Matrix([4, 4, 8]) == 4 * Matrix([1, 1, 2]) # p.21, t = 2

# Ex 9-1-6 (p.23): eigenvalues of a triangular matrix
T = Matrix([[2, 3, 4], [0, 5, -4], [0, 0, 5]])
cpT = (T - lam * eye(3)).det()
assert expand(cpT - (2 - lam) * (5 - lam) ** 2) == 0
assert roots(cpT, lam) == {2: 1, 5: 2}

# p.24 warning, illustrated with the 2x2 A (extra): RREF(A) = I has eigenvalue 1 only, A has 1 and 3
assert A.rref()[0] == eye(2) and set(A.eigenvals()) == {1, 3}
print("9-1: all checks passed")
