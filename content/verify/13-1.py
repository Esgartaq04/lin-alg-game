"""Recompute every worked example in lecture 13-1. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, sqrt, symbols, eye, diag, simplify, zeros

lam = symbols("lambda")

# Ex 13-1-1 (pp. 8-12): orthogonally diagonalize A
A = Matrix([[3, -2, 4], [-2, 6, 2], [4, 2, 3]])
assert A == A.T
cp = (A - lam * eye(3)).det()
assert simplify(cp + (lam + 2) * (lam - 7) ** 2) == 0          # det(A - lam I) = -(lam+2)(lam-7)^2
assert simplify(cp - (2 + lam) * (7 - lam) ** 2) != 0          # ERROR p.8: notes drop the minus sign
assert (A + 2 * eye(3)).rref()[0] == Matrix([[1, 0, 1], [0, 1, R(1, 2)], [0, 0, 0]])
assert (A - 7 * eye(3)).rref()[0] == Matrix([[1, R(1, 2), -1], [0, 0, 0], [0, 0, 0]])
v1, v2, v3 = Matrix([-1, R(-1, 2), 1]), Matrix([R(-1, 2), 1, 0]), Matrix([1, 0, 1])
assert A * v1 == -2 * v1 and A * v2 == 7 * v2 and A * v3 == 7 * v3
assert v1.dot(v2) == 0 and v1.dot(v3) == 0 and v2.dot(v3) == R(-1, 2)   # p.9: v2, v3 not orthogonal
assert v1.norm() == R(3, 2)
u1 = v1 / v1.norm()
assert u1 == Matrix([R(-2, 3), R(-1, 3), R(2, 3)])                       # p.10
coef = v3.dot(v2) / v2.dot(v2)
assert coef == R(-2, 5)
w3 = v3 - coef * v2
assert w3 == Matrix([R(4, 5), R(2, 5), 1])                               # p.10
assert v2.norm() == sqrt(5) / 2 and w3.norm() == 3 * sqrt(5) / 5         # p.11
u2, u3 = v2 / v2.norm(), w3 / w3.norm()
assert simplify(u2 - Matrix([-1, 2, 0]) / sqrt(5)) == zeros(3, 1)
assert simplify(u3 - Matrix([4, 2, 5]) / (3 * sqrt(5))) == zeros(3, 1)
P, D = Matrix.hstack(u1, u2, u3), diag(-2, 7, 7)
assert simplify(P.T * P) == eye(3) and simplify(P * D * P.T) == A
# ERROR p.12: final P has (2,1) entry 1/3 instead of -1/3; that P is not orthogonal and PDP^T != A
P_notes = P.copy(); P_notes[1, 0] = R(1, 3)
assert simplify(P_notes.T * P_notes) != eye(3) and simplify(P_notes * D * P_notes.T) != A

# p.3 examples
S = Matrix([[1, 4, -5], [4, 2, 6], [-5, 6, 3]]); assert S == S.T
N = Matrix([[0, 2, -3, 7], [2, 1, 6, -2], [-3, 6, 0, 8], [7, -4, 8, 1]]); assert N != N.T and N[1, 3] != N[3, 1]
print("13-1: all checks passed")
