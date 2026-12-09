"""Recompute every worked example in lecture 13-2. Exits non-zero on any mismatch."""
from sympy import Matrix, sqrt, symbols, eye, simplify, zeros

lam = symbols("lambda")

# Ex 13-2-1 (pp. 4-9): singular values of a 2x3 matrix
A = Matrix([[0, 1, 1], [1, 1, 0]])
AtA = A.T * A
assert AtA == Matrix([[1, 1, 0], [1, 2, 1], [0, 1, 1]]) and AtA == AtA.T     # p.5
cp = (AtA - lam * eye(3)).det()
assert simplify(cp - ((1 - lam) * ((2 - lam) * (1 - lam) - 1) - (1 - lam))) == 0  # p.5 1st-row expansion
assert simplify(cp - (1 - lam) * (lam**2 - 3 * lam)) == 0
assert simplify(cp - lam * (1 - lam) * (lam - 3)) == 0
assert sorted(AtA.eigenvals(), reverse=True) == [3, 1, 0]
# p.6 RREFs and eigenvectors
assert (AtA - 3 * eye(3)).rref()[0] == Matrix([[1, 0, -1], [0, 1, -2], [0, 0, 0]])
assert (AtA - eye(3)).rref()[0] == Matrix([[1, 0, 1], [0, 1, 0], [0, 0, 0]])
assert AtA.rref()[0] == Matrix([[1, 0, -1], [0, 1, 1], [0, 0, 0]])
x1, x2, x3 = Matrix([1, 2, 1]), Matrix([-1, 0, 1]), Matrix([1, -1, 1])
assert AtA * x1 == 3 * x1 and AtA * x2 == x2 and AtA * x3 == zeros(3, 1)
assert x1.dot(x2) == 0 and x1.dot(x3) == 0 and x2.dot(x3) == 0
# p.7 norms, unit vectors, A v_i
assert (x1.norm(), x2.norm(), x3.norm()) == (sqrt(6), sqrt(2), sqrt(3))
v1, v2, v3 = x1 / sqrt(6), x2 / sqrt(2), x3 / sqrt(3)
Av1, Av2, Av3 = A * v1, A * v2, A * v3
assert simplify(Av1 - Matrix([3, 3]) / sqrt(6)) == zeros(2, 1)
assert simplify(Av2 - Matrix([1, -1]) / sqrt(2)) == zeros(2, 1)
assert Av3 == zeros(2, 1)
# p.8 orthogonality and lengths
assert simplify(Av1.dot(Av2)) == 0 and Av1.dot(Av3) == 0 and Av2.dot(Av3) == 0
assert simplify(Av1.norm() - sqrt(3)) == 0 and simplify(Av2.norm() - 1) == 0 and Av3.norm() == 0
# p.9 singular values = sqrt of eigenvalues of A^T A; rank = number of positive ones
sigmas = [sqrt(e) for e in (3, 1, 0)]
assert sigmas == [sqrt(3), 1, 0]
assert [simplify(w.norm()) for w in (Av1, Av2, Av3)] == sigmas
assert A.rank() == 2 == sum(1 for s in sigmas if s > 0)

# Ex 13-2-2 (pp. 10-11): rank 2, nullity 1 for T: R^3 -> R^2
assert A.rank() == 2 and len(A.nullspace()) == 1 and A.shape[1] - A.rank() == 1
# Wording note p.11: sigma_i are SEMI-axis lengths; +-A v1 are both on the image, 2*sqrt(3) apart
assert simplify((Av1 - (-Av1)).norm() - 2 * sqrt(3)) == 0
print("13-2: all checks passed")
