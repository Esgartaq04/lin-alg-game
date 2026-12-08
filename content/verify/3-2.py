"""Recompute every worked example in lecture 3-2. Exits non-zero on any mismatch."""
from sympy import Matrix, eye, zeros, ShapeError


def undefined(f):
    try:
        f()
    except ShapeError:
        return True
    return False


# Ex 3-2-1 (pp. 2-3): entries and columns
A = Matrix([[1, 1, -2], [2, 3, 4]])
assert A[0, 1] == 1 and A[1, 2] == 4
assert A[:, 0] == Matrix([1, 2]) and A[:, 2] == Matrix([-2, 4])

# Ex 3-2-2 (p. 5): scaling, adding, undefined sum
A = Matrix([[1, 2, 3], [-1, 0, 4]])
B = Matrix([[4, 2, 2], [0, 9, -8]])
C = Matrix([[-1, -2], [3, 6]])
assert 3 * C == Matrix([[-3, -6], [9, 18]])
assert A + B == Matrix([[5, 4, 5], [-1, 9, -4]])
assert undefined(lambda: B + 2 * C)

# Ex 3-2-3 (p. 7): size rules for AX
assert (zeros(3, 4) * zeros(4, 1)).shape == (3, 1)
assert (zeros(3, 3) * zeros(3, 1)).shape == (3, 1)
assert undefined(lambda: zeros(3, 4) * zeros(3, 1))

# Ex 3-2-4 (p. 8): linear combination of columns
M, x = Matrix([[1, 1, 1], [1, 2, 3]]), Matrix([2, 3, 4])
assert sum((x[j] * M[:, j] for j in range(3)), zeros(2, 1)) == M * x == Matrix([9, 20])

# Ex 3-2-5 (p. 8)
M, x = Matrix([[2, -1], [1, 3], [-1, 0]]), Matrix([2, -3])
assert 2 * M[:, 0] == Matrix([4, 2, -2]) and 3 * M[:, 1] == Matrix([-3, 9, 0])
assert M * x == Matrix([7, -7, -2])

# Ex 3-2-6 (p. 9): undefined
assert undefined(lambda: Matrix([[1, 2, 3], [1, 1, 1]]) * Matrix([4, 5]))

# Ex 3-2-7 (p. 9)
assert Matrix([[2, 0], [0, 2]]) * Matrix([1, 3]) == Matrix([2, 6])

# Ex 3-2-8 (pp. 10-11): system == vector form == matrix form (symbolically)
from sympy import symbols
x1, x2, x3 = symbols("x1 x2 x3")
X = Matrix([x1, x2, x3])
lhs = Matrix([x1 - 6 * x2 + x3, 2 * x2 - x3, 9 * x1 + 9 * x2 + 4 * x3])
vec = x1 * Matrix([1, 0, 9]) + x2 * Matrix([-6, 2, 9]) + x3 * Matrix([1, -1, 4])
Asys = Matrix([[1, -6, 1], [0, 2, -1], [9, 9, 4]])
assert (lhs - vec).expand() == zeros(3, 1) and (lhs - Asys * X).expand() == zeros(3, 1)

# Ex 3-2-9 (p. 12): size rule for AB
assert (zeros(2, 3) * zeros(3, 4)).shape == (2, 4)
assert undefined(lambda: zeros(2, 3) * zeros(2, 2))
assert (zeros(2, 2) * zeros(2, 3)).shape == (2, 3)

# Ex 3-2-10 (pp. 15-17): row-column rule
A = Matrix([[1, -1, 3, 2], [0, 4, 5, -3]])
B = Matrix([[1, 1, 1], [0, 1, 2], [2, 3, 1], [-1, -5, 10]])
AB = A * B
assert AB.shape == (2, 3)
assert sum(A[0, k] * B[k, 0] for k in range(4)) == 5      # p.15
assert sum(A[1, k] * B[k, 2] for k in range(4)) == -17    # p.16
assert [1 - 0 + 6 - 2, 1 - 1 + 9 - 10, 1 - 2 + 3 + 20, 0 + 0 + 10 + 3, 0 + 4 + 15 + 15, 0 + 8 + 5 - 30] == list(AB)  # p.17
assert AB == Matrix([[5, -1, 22], [13, 34, -17]])

# Ex 3-2-11 (p. 18): first column via Definition 1
col = sum((B[k, 0] * A[:, k] for k in range(4)), zeros(2, 1))
assert col == Matrix([5, 13]) == AB[:, 0]
assert Matrix.hstack(*[A * B[:, j] for j in range(3)]) == AB   # Definition 1 == Definition 2

# Ex 3-2-12 (p. 19): zero matrix products
N = Matrix([[1, 4], [2, 5], [3, 6]])
assert zeros(2, 3) * N == zeros(2, 2)
assert undefined(lambda: zeros(2, 2) * N)

# Ex 3-2-13 (p. 20): identity
M = Matrix([[-1, 1], [2, 0], [0, 3]])
assert M * eye(2) == M and eye(3) * M == M

# Ex 3-2-14 (p. 20): square, not entrywise square
S = Matrix([[1, 2], [3, 4]])
assert S ** 2 == S * S == Matrix([[7, 10], [15, 22]])
assert S ** 2 != S.applyfunc(lambda t: t ** 2)
assert S ** 0 == eye(2) and S ** 1 == S

# Ex 3-2-15 (pp. 21-22): non-commutativity
assert (zeros(2, 3) * zeros(3, 4)).shape == (2, 4) and undefined(lambda: zeros(3, 4) * zeros(2, 3))
assert (zeros(2, 3) * zeros(3, 2)).shape == (2, 2) and (zeros(3, 2) * zeros(2, 3)).shape == (3, 3)
A, B = Matrix([[1, 2], [3, 1]]), Matrix([[-1, 0], [2, 3]])
assert A * B == Matrix([[3, 6], [-1, 3]]) and B * A == Matrix([[-1, -2], [11, 7]]) and A * B != B * A

# p.22 associativity (spot check; C is not from the notes)
C = Matrix([[2, 0], [1, 1]])
assert (A * B) * C == A * (B * C)

print("3-2: all checks passed")
