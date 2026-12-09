"""Recompute every worked example in lecture 11-2. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, sqrt, simplify, eye, zeros

u1, u2, u3 = Matrix([1, 0, 1]), Matrix([-1, 4, 1]), Matrix([2, 1, -2])

# Ex 11-2-1 (p. 3): orthogonal, not orthonormal; normalize
assert u1.dot(u2) == 0 and u1.dot(u3) == 0 and u2.dot(u3) == 0
assert u1.norm() == sqrt(2) and u2.norm() == sqrt(18) == 3 * sqrt(2) and u3.norm() == 3
n1, n2, n3 = u1 / sqrt(2), u2 / (3 * sqrt(2)), u3 / 3
assert simplify(n1 - Matrix([1, 0, 1]) / sqrt(2)) == zeros(3, 1)
assert simplify(n2 - Matrix([-1, 4, 1]) / (3 * sqrt(2))) == zeros(3, 1)
assert n3 == Matrix([R(2, 3), R(1, 3), R(-2, 3)])
N = Matrix.hstack(n1, n2, n3)
assert simplify(N.T * N) == eye(3)                                     # orthonormal
assert Matrix.hstack(u1, u2, u3).rank() == N.rank() == 3                # same span (all of R^3)

# Ex 11-2-2 (p. 4): pivot in every column, so a basis for R^3
assert Matrix.hstack(u1, u2, u3).rref()[0] == eye(3)

# Ex 11-2-3 (pp. 6-7): Fourier expansion two ways
x = Matrix([8, -4, -3])
aug = Matrix.hstack(u1, u2, u3, x)
assert aug.rref()[0] == Matrix([[1, 0, 0, R(5, 2)], [0, 1, 0, R(-3, 2)], [0, 0, 1, 2]])   # p. 6
assert x.dot(u2) == -27 and u2.dot(u2) == 18 and x.dot(u3) == 18 and u3.dot(u3) == 9     # p. 7
c = [x.dot(u) / u.dot(u) for u in (u1, u2, u3)]
assert c == [R(5, 2), R(-3, 2), 2]
assert c[0] * u1 + c[1] * u2 + c[2] * u3 == x

# Ex 11-2-4 (p. 10): U^T U = I_2, U U^T != I_3
U = Matrix([[1 / sqrt(6), -1 / sqrt(2)], [2 / sqrt(6), 0], [1 / sqrt(6), 1 / sqrt(2)]])
assert simplify(U.T * U) == eye(2)
UUt = simplify(U * U.T)
assert UUt.shape == (3, 3) and UUt[0, 0] == R(2, 3) and UUt != eye(3)

print("11-2: all checks passed")
