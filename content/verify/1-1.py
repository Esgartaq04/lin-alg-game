"""Recompute every worked example in lecture 1-1. Exits non-zero on any mismatch."""
from sympy import symbols, sqrt, pi, sin, Rational as R, Poly, expand, solve, linsolve, Matrix, Eq

x, y, z, x1, x2, x3 = symbols("x y z x1 x2 x3")


def is_linear(lhs, rhs, vs):
    """Linear equation: lhs - rhs is a polynomial of total degree <= 1 in vs."""
    d = expand(lhs - rhs)
    return d.is_polynomial(*vs) and Poly(d, *vs).total_degree() <= 1

# Ex 1-1-1 (p.2): x1 - 3 = 6 - 2x2 + x3 is the same equation as x1 + 2x2 - x3 = 9
assert expand((x1 - 3) - (6 - 2 * x2 + x3)) == expand((x1 + 2 * x2 - x3) - 9)

# Ex 1-1-2 (p.3): linear and non-linear equations
assert is_linear(2 * x + 3 * y, 6, [x, y])
assert is_linear(5 * x - y + z, R(1, 2), [x, y, z])
assert is_linear(sqrt(2) * x1, pi * x2 + 50, [x1, x2])
assert expand(sqrt(2) * x1 - (pi * x2 + 50)) == expand(sqrt(2) * x1 - pi * x2 - 50)   # equivalently sqrt2 x1 - pi x2 = 50
assert not is_linear(x**2, y + 3, [x, y])
assert not is_linear(x + y + x * y, 1, [x, y])
assert not is_linear(sin(x), sqrt(2) / 2, [x])
# 2x1 - 3x2 + 4x3 has no equals sign: not an equation (nothing to check)

# Ex 1-1-3 (p.5): (1,2,3) solves x1 - x2 + 2x3 = 5, 2x1 + x2 - x3 = 1
s = {x1: 1, x2: 2, x3: 3}
assert (x1 - x2 + 2 * x3).subs(s) == 5 and (2 * x1 + x2 - x3).subs(s) == 1

# Ex 1-1-4 (pp. 6-7): x + 2y = 8, 2x - y = 1 by graphing
assert solve(Eq(x + 2 * y, 8), y)[0] == -x / 2 + 4      # slope -1/2, y-intercept (0,4)
assert solve(Eq(2 * x - y, 1), y)[0] == 2 * x - 1       # slope 2, y-intercept (0,-1)
# ERROR p.7: (0,4) and (0,-1) are labelled "x-intercept"; they are the y-intercepts (x = 0)
assert (-x / 2 + 4).subs(x, 0) == 4 and (2 * x - 1).subs(x, 0) == -1
assert solve(-x / 2 + 4, x) == [8] and solve(2 * x - 1, x) == [R(1, 2)]   # actual x-intercepts differ
assert linsolve([x + 2 * y - 8, 2 * x - y - 1], x, y) == {(2, 3)}

# Ex 1-1-5 (p.8): parallel lines (no solution) and the same line written two ways (infinitely many)
assert linsolve([x + 2 * y - 8, x + 2 * y - 9], x, y).is_empty
sol = linsolve([x + 2 * y - 8, 2 * x + 4 * y - 16], x, y)
assert sol == {(8 - 2 * y, y)}                           # one free variable: infinitely many
assert Matrix([[1, 2, 8], [2, 4, 16]]).rank() == 1

# Ex 1-1-6 (pp. 10-12): method of elimination
E1, E2 = (x + 2 * y, 8), (2 * x - y, 1)
lhs, rhs = expand(E2[0] - 2 * E1[0]), E2[1] - 2 * E1[1]
assert lhs == -5 * y and rhs == -15                      # (2x-y)-2(x+2y) = -5y; 1-2(8) = -15
assert rhs / -5 == 3                                     # y = -15/-5 = 3
assert solve(Eq(x + 2 * 3, 8), x) == [2]                 # back-substitution: x = 8 - 6 = 2
# p.12: {x+2y=8, 2x-y=1} and {x+2y=8, y=3} are equivalent
assert linsolve([x + 2 * y - 8, 2 * x - y - 1], x, y) == linsolve([x + 2 * y - 8, y - 3], x, y) == {(2, 3)}

print("1-1: all checks passed")
