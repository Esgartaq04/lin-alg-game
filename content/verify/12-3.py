"""Recompute every worked example in lecture 12-3. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, sqrt, eye

# Ex 12-3-1 (p.2): [A | b] is inconsistent
A, b = Matrix([[1, 1], [1, 2], [1, 3]]), Matrix([0, 0, 6])
assert Matrix.hstack(A, b).rref()[0] == eye(3)                      # pivot in final column

# Ex 12-3-2 (pp.5-7): normal equations
AtA, Atb = A.T * A, A.T * b
assert AtA == Matrix([[3, 6], [6, 14]]) and Atb == Matrix([6, 18])  # p.6
assert AtA.det() == 6
assert AtA.inv() == Matrix([[R(7, 3), -1], [-1, R(1, 2)]])
xhat = AtA.inv() * Atb
assert xhat == Matrix([-4, 3])
assert Matrix.hstack(AtA, Atb).rref()[0] == Matrix([[1, 0, -4], [0, 1, 3]])   # "row-reducing ... as well"
Ax = A * xhat
assert Ax == Matrix([-1, 2, 5])                                      # p.7
r = b - Ax
assert r == Matrix([1, -2, 1]) and r.norm() == sqrt(6)               # least-squares error sqrt(6)
assert A.T * r == Matrix([0, 0])                                     # pp.8-9: b - Ax orthogonal to col(A)
# Ax is proj_col(A) b (p.4): compare with Gram-Schmidt projection
a1, a2 = A[:, 0], A[:, 1]
w2 = a2 - a2.dot(a1) / a1.dot(a1) * a1
assert b.dot(a1) / a1.dot(a1) * a1 + b.dot(w2) / w2.dot(w2) * w2 == Ax
# p.7 writes sqrt((-1)^2+2^2+1^2): components (-1,2,1) are neither b-Ax nor Ax-b, but the value is right
written = Matrix([-1, 2, 1])
assert written != r and written != -r and written.norm() == r.norm()

# Ex 12-3-3 (p.10): points 2-4 lie on y = -1 + 2x, point 1 does not
pts = [(1, 2), (2, 3), (3, 5), (4, 7)]
assert all(y == -1 + 2 * x for x, y in pts[1:]) and pts[0][1] != -1 + 2 * pts[0][0]

# Ex 12-3-4 (pp.13-14): line of best fit
X = Matrix([[1, x] for x, _ in pts]); y = Matrix([yy for _, yy in pts])
assert X.rank() == 2 and Matrix.hstack(X, y).rank() == 3            # non-collinear: X beta = y inconsistent
XtX, Xty = X.T * X, X.T * y
assert XtX == Matrix([[4, 10], [10, 30]]) and XtX.det() == 20        # p.13
assert Xty == Matrix([17, 51])                                       # p.14
assert XtX.inv() == Matrix([[R(3, 2), R(-1, 2)], [R(-1, 2), R(1, 5)]])
assert R(3, 2) * 17 - R(1, 2) * 51 == R(51 - 51, 2) and R(-1, 2) * 17 + R(1, 5) * 51 == R(102 - 85, 10)
beta = XtX.inv() * Xty
assert beta == Matrix([0, R(17, 10)])                                # y = 17/10 x
# least-squares line beats the p.10 candidate y = -1 + 2x in sum of squared residuals
sse = lambda b0, b1: sum((yy - b0 - b1 * x) ** 2 for x, yy in pts)
assert sse(0, R(17, 10)) < sse(-1, 2)

# p.16: 1^2 + 1^2 = 2 < 4 = 2^2
assert 1**2 + 1**2 == 2 < 4 == 2**2
print("12-3: all checks passed")
