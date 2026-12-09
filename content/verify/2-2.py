"""Recompute every worked example in lecture 2-2. Exits non-zero on any mismatch."""
from sympy import Matrix, symbols, zeros

s, t = symbols("s t")

# p.2: homogeneous vs not (same coefficients, different right-hand sides)
C = Matrix([[1, -2, 4], [0, 1, -5], [6, 1, 1]])
b_hom, b_non = Matrix([0, 0, 0]), Matrix([-1, 0, 3])
assert C * zeros(3, 1) == b_hom and C * zeros(3, 1) != b_non      # trivial solution only works when RHS = 0

# Ex 2-2-1 (pp. 4-5): only the trivial solution
A1 = Matrix([[1, -2], [3, 1], [4, -1]])
aug1 = A1.row_join(zeros(3, 1))
R1, piv1 = aug1.rref()
assert R1 == Matrix([[1, 0, 0], [0, 1, 0], [0, 0, 0]]) and piv1 == (0, 1)
assert A1.nullspace() == []                                         # no free variables -> only x = 0

# Ex 2-2-2 (pp. 6-10): two free variables, parametric vector form
A2 = Matrix([[3, 6, 5, 12], [1, 2, 2, 5], [1, 2, 1, 2]])
aug2 = A2.row_join(zeros(3, 1))
R2, piv2 = aug2.rref()
assert R2 == Matrix([[1, 2, 0, -1, 0], [0, 0, 1, 3, 0], [0, 0, 0, 0, 0]])
assert piv2 == (0, 2)                                               # x1, x3 basic; x2, x4 free
x = Matrix([-2 * s + t, s, -3 * t, t])                              # p.8
assert (A2 * x).expand() == zeros(3, 1)
b1, b2 = Matrix([-2, 1, 0, 0]), Matrix([1, 0, -3, 1])               # basic solutions, p.9-10
assert x == s * b1 + t * b2
assert A2 * b1 == zeros(3, 1) and A2 * b2 == zeros(3, 1)
assert set(map(tuple, A2.nullspace())) == {tuple(b1), tuple(b2)}

# Ex 2-2-3 (p.11): week 1 example, non-homogeneous
A3 = Matrix([[3, 2, 3, -2], [1, 1, 1, 0], [1, 2, 1, -1]])
b3 = Matrix([1, 3, 2])
p, v = Matrix([1, 2, 0, 3]), Matrix([-1, 0, 1, 0])
assert Matrix([1 - t, 2, t, 3]) == p + t * v
assert (A3 * (p + t * v)).expand() == b3
assert A3 * v == zeros(3, 1)                                        # t-part solves the homogeneous system
R3, piv3 = A3.row_join(b3).rref()
assert piv3 == (0, 1, 3)                                            # consistent, x3 free

# Ex 2-2-4 (p.13): ranks of the coefficient matrices
assert A1.shape == (3, 2) and A1.rank() == 2
assert A2.shape == (3, 4) and A2.rank() == 2
assert A3.shape == (3, 4) and A3.rank() == 3
# number of free variables = n - r (p.15)
assert A1.cols - A1.rank() == 0 and A2.cols - A2.rank() == 2 and A3.cols - A3.rank() == 1

# Ex 2-2-5 (p.14): possible ranks = 0..min(m, n)
for (m, n), ranks in {(3, 4): [0, 1, 2, 3], (5, 2): [0, 1, 2], (4, 4): [0, 1, 2, 3, 4]}.items():
    assert list(range(min(m, n) + 1)) == ranks
    assert zeros(m, n).rank() == 0                                  # rank 0 = all-zero matrix

# Ex 2-2-6 (p.15): homogeneous, 4 equations in 6 unknowns -> at least 2 free variables
m, n = 4, 6
assert n - min(m, n) == 2
print("2-2: all checks passed")
