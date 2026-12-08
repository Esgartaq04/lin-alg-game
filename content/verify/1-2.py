"""Recompute every worked example in lecture 1-2. Exits non-zero on any mismatch."""
from sympy import Matrix, Rational as R


def lead(row):
    """Column index of the leading entry, or None for a zero row."""
    return next((j for j, x in enumerate(row) if x != 0), None)


def is_echelon(M):
    leads = [lead(M.row(i)) for i in range(M.rows)]
    nz = [c for c in leads if c is not None]
    zeros_at_bottom = leads[:len(nz)] == nz                      # rule 1
    return zeros_at_bottom and all(a < b for a, b in zip(nz, nz[1:]))  # rule 2


def is_rref(M):
    if not is_echelon(M):
        return False
    for i in range(M.rows):
        c = lead(M.row(i))
        if c is not None and (M[i, c] != 1 or any(M[k, c] != 0 for k in range(M.rows) if k != i)):
            return False                                          # rules 3, 4
    return True


# Ex 1-2-1 (p.2): sizes
assert Matrix([[1, 2, 3], [4, 5, 6]]).shape == (2, 3)
assert Matrix([[7, 8], [9, 10]]).shape == (2, 2)
assert Matrix([11, 12, 13]).shape == (3, 1)

# Ex 1-2-2 (pp.3-4): coefficient and augmented matrices of 3x+2y+3z-2w=1, x+y+z=3, x+2y+z-w=2
C = Matrix([[3, 2, 3, -2], [1, 1, 1, 0], [1, 2, 1, -1]])
Aug = C.row_join(Matrix([1, 3, 2]))
assert C.shape == (3, 4) and Aug.shape == (3, 5)                  # m x n and m x (n+1)
assert Aug == Matrix([[3, 2, 3, -2, 1], [1, 1, 1, 0, 3], [1, 2, 1, -1, 2]])

# Ex 1-2-3 (p.5): one example of each row operation
M = Matrix([[1, 2, 3], [4, 5, 6]])
assert M.elementary_row_op("n<->m", row1=0, row2=1) == Matrix([[4, 5, 6], [1, 2, 3]])
assert M.elementary_row_op("n->kn", row=0, k=-2) == Matrix([[-2, -4, -6], [4, 5, 6]])
assert M.elementary_row_op("n->n+km", row=1, k=4, row2=0) == Matrix([[1, 2, 3], [8, 13, 18]])

# Ex 1-2-4 (p.7): classification
assert not is_echelon(Matrix([[1, 2, 3, 4], [-1, 1, 0, 4], [0, 0, 1, 3]]))
for E in (Matrix([[1, 2, 3], [0, 1, 4], [0, 0, 1], [0, 0, 0]]), Matrix([[3, 2, 0, -1], [0, 4, 0, 3], [0, 0, 0, 5]])):
    assert is_echelon(E) and not is_rref(E)
for Rr in (Matrix.eye(3), Matrix([[1, 0, 2, 0], [0, 1, 3, 0], [0, 0, 0, 1]]), Matrix([[1, 0], [0, 0], [0, 0]])):
    assert is_rref(Rr) and Rr.rref()[0] == Rr

# Ex 1-2-5 (pp.9-14): RREF of A, every intermediate matrix
A = Matrix([[3, 5, 7, 9], [1, 3, 5, 7], [5, 7, 9, 1]])
steps = [
    ("n<->m", dict(row1=0, row2=1), [[1, 3, 5, 7], [3, 5, 7, 9], [5, 7, 9, 1]]),            # p.10
    ("n->n+km", dict(row=1, k=-3, row2=0), [[1, 3, 5, 7], [0, -4, -8, -12], [5, 7, 9, 1]]),  # p.11
    ("n->n+km", dict(row=2, k=-5, row2=0), [[1, 3, 5, 7], [0, -4, -8, -12], [0, -8, -16, -34]]),
    ("n->kn", dict(row=1, k=R(-1, 4)), [[1, 3, 5, 7], [0, 1, 2, 3], [0, -8, -16, -34]]),     # p.12
    ("n->n+km", dict(row=2, k=8, row2=1), [[1, 3, 5, 7], [0, 1, 2, 3], [0, 0, 0, -10]]),
    ("n->kn", dict(row=2, k=R(-1, 10)), [[1, 3, 5, 7], [0, 1, 2, 3], [0, 0, 0, 1]]),
    ("n->n+km", dict(row=1, k=-3, row2=2), [[1, 3, 5, 7], [0, 1, 2, 0], [0, 0, 0, 1]]),      # p.14
    ("n->n+km", dict(row=0, k=-7, row2=2), [[1, 3, 5, 0], [0, 1, 2, 0], [0, 0, 0, 1]]),
    ("n->n+km", dict(row=0, k=-3, row2=1), [[1, 0, -1, 0], [0, 1, 2, 0], [0, 0, 0, 1]]),
]
B = A
for op, kw, expected in steps:
    B = B.elementary_row_op(op, **kw)
    assert B == Matrix(expected), (op, kw, B)
fwd = Matrix(steps[5][2])
assert is_echelon(fwd) and not is_rref(fwd)                       # p.13: forward phase gives echelon, not yet RREF
rrefA, pivots = A.rref()
assert rrefA == B and is_rref(B) and pivots == (0, 1, 3)
print("1-2: all checks passed")
