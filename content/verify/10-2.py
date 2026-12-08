"""Recompute every worked example in lecture 10-2. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, eye, symbols, solve

# Ex 10-2-1 (pp. 3, 5-7): transition rule -> Markov matrix P
P = Matrix([[R(95, 100), R(45, 100)], [R(5, 100), R(55, 100)]])
assert all(sum(P[:, j]) == 1 and min(P[:, j]) >= 0 for j in range(2))   # p.10: columns are probability vectors
Rn, Bn = symbols("R_now B_now")
assert P * Matrix([Rn, Bn]) == Matrix([R(95, 100) * Rn + R(45, 100) * Bn,
                                       R(5, 100) * Rn + R(55, 100) * Bn])  # p.5 equations = p.6 matrix form

# Ex 10-2-2 (p. 8): 20% blue at 10:00
x0 = Matrix([R(8, 10), R(2, 10)])
x1 = P * x0
assert x1 == Matrix([R(85, 100), R(15, 100)])                            # 15% blue at 11:00
x2 = P * x1
assert x2 == Matrix([R(875, 1000), R(125, 1000)])                        # 12.5% blue at 12:00
assert P**2 * x0 == x2                                                   # p.6: P^2 takes 2 steps
assert 365 * 24 == 8760                                                  # p.9

# Ex 10-2-3 (p. 11): q = [0.9, 0.1] is a steady-state vector
q = Matrix([R(9, 10), R(1, 10)])
assert P * q == q and sum(q) == 1 and min(q) >= 0

# Ex 10-2-4 (pp. 12-14): find the steady-state vector
assert P - eye(2) == Matrix([[R(-5, 100), R(45, 100)], [R(5, 100), R(-45, 100)]])
assert (P - eye(2)).rref()[0] == Matrix([[1, -9], [0, 0]])
v = Matrix([9, 1])
assert (P - eye(2)) * v == Matrix([0, 0])
assert (P - eye(2)).nullspace()[0] == v
t = symbols("t")
assert solve(9 * t + t - 1, t) == [R(1, 10)]
assert v / 10 == q

# p.15 theorem: x_k -> q for any probability vector x0 (true here; P has all positive entries)
for start in (Matrix([1, 0]), Matrix([0, 1]), x0):
    assert max(abs(e) for e in (P**200 * start - q).evalf()) < 1e-12

# ERROR p.15: "every Markov matrix has a unique steady-state vector and x_k -> q" needs P regular.
I2 = eye(2)                                    # Markov; every probability vector is steady-state
assert I2 * Matrix([R(1, 3), R(2, 3)]) == Matrix([R(1, 3), R(2, 3)]) and I2 * q == q
S = Matrix([[0, 1], [1, 0]])                   # Markov; unique q = [1/2,1/2] but x_k oscillates
assert S * Matrix([1, 0]) == Matrix([0, 1]) and S**2 * Matrix([1, 0]) == Matrix([1, 0])
print("10-2: all checks passed")
