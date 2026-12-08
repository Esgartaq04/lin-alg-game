"""Recompute every worked example in lecture 8-2. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R, zeros, symbols


def null_basis_ok(M, basis):
    """basis vectors lie in null(M), are independent, and count = nullity"""
    B = Matrix.hstack(*basis)
    return M * B == zeros(M.rows, len(basis)) and B.rank() == len(basis) == M.cols - M.rank()


# Ex 8-2-1 (pp. 3-4): membership in null(A)
A = Matrix([[1, -3, -2], [-5, 9, 1]])
u, v, w = Matrix([5, 3, -2]), Matrix([1, 1, 1]), Matrix([9, 5])
assert [5 - 9 + 4, -25 + 27 - 2] == [0, 0] and A * u == zeros(2, 1)       # u in null(A)
assert [1 - 3 - 2, -5 + 9 + 1] == [-4, 5] and A * v == Matrix([-4, 5])    # v not in null(A)
assert A.cols != w.rows                                                     # A w undefined
# ERROR p.4: the product for v is labeled "Au", but Au = 0 != [-4, 5]
assert A * u != Matrix([-4, 5])

# Ex 8-2-2 (p. 4): membership in col(A)
A2, b = Matrix([[1, 2, 4, 4], [-1, 3, 2, 6], [2, -1, 6, -2]]), Matrix([-1, -1, 5])
Rb, piv = Matrix.hstack(A2, b).rref()
assert Rb == Matrix([[1, 0, 0, 0, R(-11, 5)], [0, 1, 0, 2, R(-19, 10)], [0, 0, 1, 0, R(5, 4)]])
assert piv == (0, 1, 2) and 4 not in piv                                    # consistent
x4 = symbols("x4")
x = Matrix([R(-11, 5), R(-19, 10) - 2 * x4, R(5, 4), x4])
assert (A2 * x - b).expand() == zeros(3, 1)                                 # infinitely many solutions

# Ex 8-2-3 (pp. 5-7, 11)
A3 = Matrix([[1, 2, 2, -5, 6], [-1, -2, -1, 1, -1], [4, 8, 5, -8, 9], [3, 6, 1, 5, -7]])
R3, piv = A3.rref()
assert R3 == Matrix([[1, 2, 0, 3, -4], [0, 0, 1, -4, 5], [0] * 5, [0] * 5]) and piv == (0, 2)
col3 = [Matrix([1, -1, 4, 3]), Matrix([2, -1, 5, 1])]
assert col3 == [A3[:, 0], A3[:, 2]] and Matrix.hstack(*col3).rank() == A3.rank() == 2
null3 = [Matrix([-2, 1, 0, 0, 0]), Matrix([-3, 0, 4, 1, 0]), Matrix([4, 0, -5, 0, 1])]
assert null_basis_ok(A3, null3) and null_basis_ok(R3, null3)               # null(A) = null(R)
assert A3.rank() == 2 and A3.cols - A3.rank() == 3                          # rank 2, nullity 3 (p.11)
# p.6: col(A) != col(R) here: column 1 of A is not in col(R) (R's rows 3-4 are zero)
assert Matrix.hstack(R3, A3[:, 0]).rank() > R3.rank()

# Ex 8-2-4 (pp. 8-9, 12)
B = Matrix([[0, 3, -6, 6, 4, -5], [3, -7, 8, -5, 8, 9], [3, -9, 12, -9, 6, 15]])
RB, piv = B.rref()
assert RB == Matrix([[1, 0, -2, 3, 0, -24], [0, 1, -2, 2, 0, -7], [0, 0, 0, 0, 1, 4]]) and piv == (0, 1, 4)
assert [Matrix([0, 3, 3]), Matrix([3, -7, -9]), Matrix([4, 8, 6])] == [B[:, 0], B[:, 1], B[:, 4]]
nullB = [Matrix([2, 2, 1, 0, 0, 0]), Matrix([-3, -2, 0, 1, 0, 0]), Matrix([24, 7, 0, 0, -4, 1])]
assert null_basis_ok(B, nullB)
assert B.rank() == 3 and B.cols - B.rank() == 3                             # rank 3, nullity 3 (p.12)

# Ex 8-2-5 (pp. 9-10, 12)
C = Matrix([[1, -3, 17, -1, 9], [2, 2, -6, 4, 12], [3, -1, 11, 4, 24], [4, 0, 8, 1, 15], [5, 0, 10, 1, 18]])
RC, piv = C.rref()
assert RC == Matrix([[1, 0, 2, 0, 3], [0, 1, -5, 0, -3], [0, 0, 0, 1, 3], [0] * 5, [0] * 5]) and piv == (0, 1, 3)
assert [Matrix([1, 2, 3, 4, 5]), Matrix([-3, 2, -1, 0, 0]), Matrix([-1, 4, 4, 1, 1])] == [C[:, 0], C[:, 1], C[:, 3]]
nullC = [Matrix([-2, 5, 1, 0, 0]), Matrix([-3, 3, 0, -3, 1])]
assert null_basis_ok(C, nullC)
assert C.rank() == 3 and C.cols - C.rank() == 2                             # rank 3, nullity 2 (p.12)

# Ex 8-2-6 (p. 2): col of a 2x3 matrix = span of its columns; it fills R^2
M = Matrix([[1, 2, 3], [4, 5, 6]])
assert M.rank() == 2 and M.cols - M.rank() == 1                             # null(M) in R^3 is nontrivial

# Ex 8-2-7 (p. 12): nullity of a 4x7 matrix is in {3,...,7}; 7 only for the zero matrix
assert zeros(4, 7).cols - zeros(4, 7).rank() == 7
E = Matrix.hstack(Matrix.eye(4), zeros(4, 3))
assert E.cols - E.rank() == 3                                               # nullity 3 attained

print("8-2: all checks passed")
