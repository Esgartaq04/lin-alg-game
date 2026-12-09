"""Recompute every worked example in lecture 6-3. Exits non-zero on any mismatch."""
from itertools import combinations
from sympy import Matrix, symbols, prod, expand

# Ex 6-3-1 (pp. 3-4): cubic through (-2,-32), (-1,0), (1,4), (2,36)
xs, ys = [-2, -1, 1, 2], [-32, 0, 4, 36]
V = Matrix([[x**k for k in range(4)] for x in xs])
assert V == Matrix([[1, -2, 4, -8], [1, -1, 1, -1], [1, 1, 1, 1], [1, 2, 4, 8]])
aug = V.row_join(Matrix(ys))
R, piv = aug.rref()
assert R == Matrix([[1, 0, 0, 0, 2], [0, 1, 0, 0, -3], [0, 0, 1, 0, 0], [0, 0, 0, 1, 5]])
assert piv == (0, 1, 2, 3)                                   # pivot in every coefficient column
x = symbols("x")
p = 2 - 3 * x + 5 * x**3
assert [p.subs(x, a) for a in xs] == ys

# Ex 6-3-2 (p. 6): det V = product of (x_j - x_i), j > i
diffs = [xs[j] - xs[i] for i, j in combinations(range(4), 2)]
assert sorted(diffs) == sorted([1, 3, 2, 4, 3, 1])           # (x2-x1)(x3-x1)(x4-x1)(x3-x2)(x4-x2)(x4-x3)
assert prod(diffs) == 72 and V.det() == 72

# p. 5 theorem / p. 7 exercise: formula holds symbolically for 2x2, 3x3, 4x4
for n in (2, 3, 4):
    t = symbols(f"x1:{n + 1}")
    Vn = Matrix([[ti**k for k in range(n)] for ti in t])
    assert expand(Vn.det() - prod(t[j] - t[i] for i, j in combinations(range(n), 2))) == 0
print("6-3: all checks passed")
