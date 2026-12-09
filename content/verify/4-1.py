"""Recompute every worked example in lecture 4-1. Exits non-zero on any mismatch."""
from sympy import Matrix, eye, symbols, linsolve, S

# Ex 4-1-1 (pp. 2-3): R2 -> R2 - 3R1 as an elementary matrix
A = Matrix([[1, -1, 2], [3, 2, -1]])
rowop = A.copy(); rowop[1, :] = A[1, :] - 3 * A[0, :]
assert rowop == Matrix([[1, -1, 2], [0, 5, -7]])                 # p.2
E = eye(2); E[1, :] = E[1, :] - 3 * E[0, :]                        # same op on I_2 (p.3)
assert E == Matrix([[1, 0], [-3, 1]])
assert E * A == rowop                                              # p.3 "same thing!"
assert E.det() != 0 and E.inv() == Matrix([[1, 0], [3, 1]])        # p.3: invertible (reverse op R2 -> R2 + 3R1)

# Ex 4-1-2 (pp. 7-8): invert a 3x3 by row-reducing [A | I]
A = Matrix([[1, 1, 1], [2, 3, 2], [3, 8, 2]])
Ainv = Matrix([[10, -6, 1], [-2, 1, 0], [-7, 5, -1]])
R, piv = Matrix.hstack(A, eye(3)).rref()
assert piv[:3] == (0, 1, 2)                                        # 3 pivots in first 3 columns
assert R == Matrix.hstack(eye(3), Ainv)                            # p.8
assert A.inv() == Ainv and A * Ainv == eye(3)                      # p.8 check: A A^{-1} = I_3

# Ex 4-1-3 (pp. 10-11): Ax = b has a unique solution for every b
b1, b2, b3 = symbols("b1 b2 b3")
b = Matrix([b1, b2, b3])
sols = linsolve((A, b), *symbols("x1 x2 x3"))
assert len(sols) == 1 and Matrix(list(sols)[0]) == Ainv * b

# Ex 4-1-4 (p. 11): this matrix is not invertible; <= 2 pivots; zero or infinitely many solutions
B = Matrix([[1, 2, 1], [-2, 3, 0], [5, -4, 1]])
assert B.det() == 0 and B.rank() == 2
xs = symbols("x1 x2 x3")
assert len(B.nullspace()) == 1                                     # b = 0: infinitely many (one free variable)
assert linsolve((B, Matrix([1, 0, 0])), *xs) == S.EmptySet         # b = e1: no solution (needs -b1 + 2b2 + b3 = 0)

# Ex 4-1-5 (p. 12): sample RREFs of non-square matrices
M1 = Matrix([[1, 0, 3, 0], [0, 1, 4, 0], [0, 0, 0, 1]])           # pivot in every row, not every column
assert M1.rref() == (M1, (0, 1, 3))
M2 = Matrix([[1, 0], [0, 1], [0, 0]])                              # pivot in every column, not every row
assert M2.rref() == (M2, (0, 1))
print("4-1: all checks passed")
