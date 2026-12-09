"""Recompute every worked example in lecture 3-3. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, eye, symbols

# 2x2 shortcut formula (p.4) agrees with the true inverse symbolically
a, b, c, d = symbols("a b c d")
M = Matrix([[a, b], [c, d]])
assert M.det() == a * d - b * c
assert (M * (Matrix([[d, -b], [-c, a]]) / M.det())).applyfunc(lambda e: e.simplify()) == eye(2)

# Ex 3-3-1 (p.4): determinants
A = Matrix([[1, -3], [2, 4]])
S = Matrix([[1, -3], [2, -6]])
assert A.det() == 1 * 4 - 2 * (-3) == 10
assert S.det() == 1 * (-6) - 2 * (-3) == 0

# Ex 3-3-2 (p.5): S not invertible, A^{-1} via shortcut
assert S.rank() < 2
Ainv = R(1, 10) * Matrix([[4, 3], [-2, 1]])
assert Ainv == Matrix([[R(2, 5), R(3, 10)], [R(-1, 5), R(1, 10)]])
assert A * Ainv == eye(2) and Ainv * A == eye(2) and A.inv() == Ainv

# Ex 3-3-3 (p.8): two systems with the same coefficient matrix
A = Matrix([[3, 5], [2, 4]])
assert A.det() == 3 * 4 - 2 * 5 == 2
Ainv = R(1, 2) * Matrix([[4, -5], [-2, 3]])
assert Ainv == Matrix([[2, R(-5, 2)], [-1, R(3, 2)]]) == A.inv()
B1, B2 = Matrix([-1, 3]), Matrix([6, 0])
X1, X2 = Ainv * B1, Ainv * B2
assert X1 == Matrix([-2 - R(15, 2), 1 + R(9, 2)]) == Matrix([R(-19, 2), R(11, 2)])
assert X2 == Matrix([12, -6])
assert A * X1 == B1 and A * X2 == B2

# p.6 / p.9: order matters; shoes-and-socks rule on concrete matrices
P, Q = Matrix([[1, -3], [2, 4]]), Matrix([[3, 5], [2, 4]])
assert Q * P.inv() != P.inv() * Q                       # BA^{-1} != A^{-1}B in general
assert (P * Q).inv() == Q.inv() * P.inv() != P.inv() * Q.inv()
assert P.inv().inv() == P
print("3-3: all checks passed")
