"""Recompute every worked example in lecture 4-2. Exits non-zero on any mismatch."""
from sympy import Matrix, symbols, eye, cos, sin, pi, simplify, zeros, ShapeError

x1, x2, x3, x, y, z, th = symbols("x1 x2 x3 x y z theta")

# Ex 4-2-1 (p.3): [1,2,3] is the arrow from (1,-1,4) to (2,1,7), and from (x,y,z) to (x+1,y+2,z+3)
assert Matrix([2, 1, 7]) - Matrix([1, -1, 4]) == Matrix([1, 2, 3])
assert Matrix([x + 1, y + 2, z + 3]) - Matrix([x, y, z]) == Matrix([1, 2, 3])

# Ex 4-2-2 (p.4): [1,3,-1] in R^3, not R^2
assert Matrix([1, 3, -1]).shape == (3, 1)

# Ex 4-2-3 (p.5): vector arithmetic
u, v, w = Matrix([1, 2, 3]), Matrix([-1, 1, 4]), Matrix([0, 2])
assert u + v == Matrix([0, 3, 7])
assert 2 * u - 3 * v == Matrix([5, 1, -6])
try:
    v + w
    assert False, "v + w should be undefined"
except ShapeError:
    pass

# Ex 4-2-4 (p.13): T(x1,x2) = (x1^2 - x2, x1) is not linear
T1 = lambda p: Matrix([p[0] ** 2 - p[1], p[0]])
a, b = Matrix([2, 1]), Matrix([3, 1])
assert T1(a + b) == Matrix([23, 5]) and T1(a) + T1(b) == Matrix([11, 5])

# Ex 4-2-5 (p.13): T(x,y,z) = (x - 2y, 2 + 3x) sends 0 to (0,2)
T2 = lambda p: Matrix([p[0] - 2 * p[1], 2 + 3 * p[0]])
assert T2(zeros(3, 1)) == Matrix([0, 2])

# Ex 4-2-6 (p.14): T(x) = Ax
A = Matrix([[1, -1, 2], [0, 3, 4]])
assert A * Matrix([x1, x2, x3]) == Matrix([x1 - x2 + 2 * x3, 3 * x2 + 4 * x3])

# Ex 4-2-7 (pp.15-17): key example
p, q, bvec = Matrix([2, 1, 3]), Matrix([-1, 4, 2]), Matrix([5, -2, 4])
Tp, Tq = Matrix([0, 4, -2]), Matrix([1, 0, 1])
aug = Matrix.hstack(p, q, bvec)
assert aug.rref()[0] == Matrix([[1, 0, 2], [0, 1, -1], [0, 0, 0]])   # p.16
assert 2 * p - q == bvec
assert 2 * Tp - Tq == Matrix([-1, 8, -5])                            # p.17 boxed answer

# Ex 4-2-8 (p.19): standard basis vectors are the columns of I
assert eye(7)[:, 3] == Matrix([0, 0, 0, 1, 0, 0, 0])

# Ex 4-2-9 (pp.20-21): standard matrix of T(x1,x2) = (2x1 - x2, x1 + 3x2, 4x1)
T3 = lambda p: Matrix([2 * p[0] - p[1], p[0] + 3 * p[1], 4 * p[0]])
e1, e2 = Matrix([1, 0]), Matrix([0, 1])
assert T3(e1) == Matrix([2, 1, 4]) and T3(e2) == Matrix([-1, 3, 0])
S = Matrix.hstack(T3(e1), T3(e2))
assert S == Matrix([[2, -1], [1, 3], [4, 0]])
assert S * Matrix([x1, x2]) == T3([x1, x2])

# Ex 4-2-10 (pp.22-24): rotation by 90 CCW, and the general rotation matrix at theta = pi/2
R90 = Matrix([[0, -1], [1, 0]])
assert R90 * e1 == Matrix([0, 1]) and R90 * e2 == Matrix([-1, 0])
assert R90 * Matrix([x1, x2]) == Matrix([-x2, x1])
Rth = Matrix([[cos(th), -sin(th)], [sin(th), cos(th)]])
assert Rth.subs(th, pi / 2) == R90
assert simplify(Rth.T * Rth) == eye(2) and simplify(Rth.det()) == 1   # length-preserving, no flip

# Ex 4-2-11 (pp.25-26): image of the unit square
M = Matrix([[3, -1], [1, 2]])
assert M * Matrix([x1, x2]) == Matrix([3 * x1 - x2, x1 + 2 * x2])
corners = {(0, 0): (0, 0), (1, 0): (3, 1), (0, 1): (-1, 2), (1, 1): (2, 3)}
for c, img in corners.items():
    assert M * Matrix(c) == Matrix(img)
assert M * Matrix([1, 1]) == M * e1 + M * e2   # parallelogram

print("4-2: all checks passed")
