"""Recompute every worked example in lecture 5-1. Exits non-zero on any mismatch."""
from sympy import Matrix, symbols, sin, cos, pi, sqrt, eye, simplify, expand_trig, zeros
from sympy.matrices.common import ShapeError

x, th, ph = symbols("x theta phi")

# Ex 5-1-1 (p.2): sin(x^2+1) = f(u(x)) with inside u = x^2+1, outside f = sin
u = x**2 + 1
assert sin(u) == sin(x**2 + 1)

# p.4: matrix of T2∘T1 is AB (B = n×p matrix of T1, A = m×n matrix of T2); spot check p=4, n=3, m=2
B = Matrix([[1, 2, 0, -1], [3, -1, 4, 2], [0, 5, 1, 1]])     # T1: R^4 -> R^3
A = Matrix([[2, -1, 3], [1, 0, -2]])                          # T2: R^3 -> R^2
xs = Matrix(symbols("x1:5"))
assert (A * (B * xs)).expand() == ((A * B) * xs).expand()      # T2(T1(x)) = (AB)x
assert (A * B).shape == (2, 4)                                 # m×p

# Ex 5-1-2 (p.5): two 2x3 matrices can be added but not multiplied
M, N = Matrix([[1, 2, 3], [4, 5, 6]]), Matrix([[0, 1, 0], [1, 0, 1]])
assert (M + N).shape == (2, 3)
try:
    M * N
    raise AssertionError("2x3 times 2x3 should be undefined")
except ShapeError:
    pass

# Ex 5-1-3 (pp.6-7): rotation matrices give the angle-addition formulas
def rot(a):
    return Matrix([[cos(a), -sin(a)], [sin(a), cos(a)]])

prod = rot(ph) * rot(th)                                       # [matrix of S][matrix of T]
written = Matrix([                                             # p.7, as written
    [cos(th) * cos(ph) - sin(th) * sin(ph), -sin(th) * cos(ph) - cos(th) * sin(ph)],
    [cos(th) * sin(ph) + sin(th) * cos(ph), -sin(th) * sin(ph) + cos(th) * cos(ph)],
])
assert (prod - written).expand() == zeros(2, 2)
assert (expand_trig(rot(th + ph)) - written).expand() == zeros(2, 2)
assert simplify(cos(th + ph) - (cos(th) * cos(ph) - sin(th) * sin(ph))) == 0
assert simplify(sin(th + ph) - (cos(th) * sin(ph) + sin(th) * cos(ph))) == 0

# Ex 5-1-4 (p.3, posed only; answer is `extra`): scale by 3, then rotate CCW 135 degrees
R135 = rot(3 * pi / 4)
assert R135 == Matrix([[-sqrt(2) / 2, -sqrt(2) / 2], [sqrt(2) / 2, -sqrt(2) / 2]])
C = R135 * (3 * eye(2))                                        # rotation (second) on the left
assert C == Matrix([[-3 * sqrt(2) / 2, -3 * sqrt(2) / 2], [3 * sqrt(2) / 2, -3 * sqrt(2) / 2]])

print("5-1: all checks passed")
