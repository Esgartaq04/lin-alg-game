# Lecture index

Generated from each file's frontmatter. Order is by lecture number. "Depends on" lists earlier lectures whose ideas the lecture uses.

## Linear systems (`linear-systems`)

| Lecture | Title | Pages | Textbook | Depends on |
|---|---|---|---|---|
| [1-1](1-1.md) | Systems of linear equations | 12 | Lay pp. 1–4; Kuttler pp. 3–11 | — |
| [1-2](1-2.md) | Coefficient & augmented matrices, row reduction, reduced echelon form [RREF] | 14 | Lay pp. 12–17; Kuttler pp. 16–23 | 1-1 |
| [2-1](2-1.md) | Solution sets of linear systems | 14 | Lay pp. 5–8, pp. 18–21; Kuttler pp. 14–15, 23–28 | 1-1, 1-2 |
| [2-2](2-2.md) | Homogeneous systems, parametric form for solution sets, rank | 15 | Lay 1.5; Kuttler pp. 31–36 | 1-1, 1-2, 2-1 |
| [3-1](3-1.md) | Polynomial interpolation & other applications | 15 | Lay 1.6; Kuttler pp. 37–47, 140–144 | 1-1, 1-2, 2-1, 2-2 |

## Matrix algebra (`matrix-algebra`)

| Lecture | Title | Pages | Textbook | Depends on |
|---|---|---|---|---|
| [3-2](3-2.md) | Matrix arithmetic | 22 | Lay 1.4, 2.1; Kuttler §§2.1, 2.2 | 1-1, 1-2 |
| [3-3](3-3.md) | Definition of matrix inverses, 2x2 case | 9 | Lay pp. 104–107; Kuttler pp. 72–75 | 1-1, 3-2 |
| [4-1](4-1.md) | Elementary matrices, matrix inverses in general | 12 | Lay pp. 108–111, 114; Kuttler pp. 76–94 | 1-2, 2-1, 2-2, 3-2, 3-3 |
| [4-2](4-2.md) | Vectors and linear transformations | 26 | Lay 1.8 (pp. 71–73); Kuttler §§4.1–4.2, 5.1–5.2 | 1-1, 1-2, 3-2 |
| [5-1](5-1.md) | Composition of linear transformations and matrix products | 7 | Lay pp. 96–97; Kuttler §§5.3, 5.4 | 3-2, 4-2 |
| [5-2](5-2.md) | LU factorization | 15 | Lay 2.5; Kuttler pp. 96–98, 100–104 | 1-2, 2-1, 5-1 |

## Determinants (`determinants`)

| Lecture | Title | Pages | Textbook | Depends on |
|---|---|---|---|---|
| [6-1](6-1.md) | Definition of the determinant | 11 | Lay 3.1; Kuttler pp. 109–114, 115–125 | 3-3, 4-1, 5-1 |
| [6-2](6-2.md) | Properties of the determinant | 13 | Lay 3.2; Kuttler pp. 115–125 | 1-2, 3-2, 4-1, 6-1 |
| [6-3](6-3.md) | Polynomial interpolation revisited | 7 | Kuttler pp. 140–144 | 3-1, 4-1, 6-1, 6-2 |

## Subspaces (`subspaces`)

| Lecture | Title | Pages | Textbook | Depends on |
|---|---|---|---|---|
| [7-1](7-1.md) | Span and linear dependence/independence | 23 | Lay 1.3, 1.7; Kuttler pp. 199–207 | 1-2, 2-1, 2-2, 4-2 |
| [7-2](7-2.md) | Subspaces of R^n, bases, dimension | 13 | Lay 2.8, 2.9; Kuttler pp. 209–215 | 1-2, 4-2, 7-1 |
| [8-1](8-1.md) | More on bases, coordinates with respect to a basis | 12 | Lay 2.8, 2.9; Kuttler pp. 215–220 | 1-2, 7-1, 7-2 |
| [8-2](8-2.md) | Notes on null and column spaces of matrices | 12 | Lay 2.8, 2.9; Kuttler section 4.10 | 1-2, 2-1, 2-2, 7-1, 7-2 |

## Eigenvalues (`eigenvalues`)

| Lecture | Title | Pages | Textbook | Depends on |
|---|---|---|---|---|
| [9-1](9-1.md) | Eigenvalues, eigenvectors, and the characteristic polynomial | 24 | Lay 5.1, 5.2; Kuttler §7.1 | 1-2, 2-2, 4-1, 4-2, 6-1, 6-2, 7-2, 8-1, 8-2 |
| [10-1](10-1.md) | Diagonalization, powers of matrices | 24 | Lay 5.3; Kuttler §7.2, pp. 369–370 | 2-2, 3-3, 4-1, 6-1, 7-1, 7-2, 8-2, 9-1 |
| [10-2](10-2.md) | Markov [stochastic] matrices | 15 | Lay 4.9; Kuttler pp. 375–380 | 2-2, 5-1, 9-1, 10-1 |

## Orthogonality (`orthogonality`)

| Lecture | Title | Pages | Textbook | Depends on |
|---|---|---|---|---|
| [11-1](11-1.md) | The transpose, dot products, orthogonality | 20 | Lay p. 101, 6.1; Kuttler §§ 2.3, 4.3–4.4 | 3-2, 5-1, 6-2, 7-1, 7-2 |
| [11-2](11-2.md) | Orthogonal sets and orthogonal matrices | 11 | Lay 6.2; Kuttler pp. 231–239 | 1-2, 7-1, 7-2, 8-1, 11-1 |
| [11-3](11-3.md) | The Gram-Schmidt process | 9 | Lay pp. 356–358; Kuttler pp. 240–242 | 1-2, 7-1, 7-2, 11-1, 11-2 |
| [12-1](12-1.md) | QR factorization | 9 | Lay pp. 359–360; Kuttler pp. 417–420 | 5-2, 8-2, 9-1, 10-1, 11-2, 11-3 |
| [12-2](12-2.md) | Orthogonal projection | 9 | Lay 6.3; Kuttler pp. 243–250 | 2-2, 8-2, 11-1, 11-2, 11-3 |
| [12-3](12-3.md) | Least-squares solutions, simple linear regression | 16 | Lay 6.5, 6.6; Kuttler pp. 251–257 | 1-2, 3-3, 8-2, 11-1, 11-3, 12-2 |

## Symmetric matrices and the SVD (`symmetric-svd`)

| Lecture | Title | Pages | Textbook | Depends on |
|---|---|---|---|---|
| [13-1](13-1.md) | Symmetric matrices, the spectral theorem, orthogonal diagonalization | 12 | Lay 7.1; Kuttler pp. 394–402 | 8-2, 9-1, 10-1, 11-1, 11-2, 11-3 |
| [13-2](13-2.md) | Singular values | 11 | Lay 7.4; Kuttler pp. 403–411 | 2-2, 4-2, 8-2, 9-1, 11-1, 11-2, 13-1 |
| [14-1](14-1.md) | The singular value decomposition [SVD] | 8 | Lay 7.4; Kuttler pp. 403–411 (cont.) | 2-2, 9-1, 11-2, 13-1, 13-2 |
| [14-2](14-2.md) | Applications of the SVD | 10 | not in textbooks | 1-2, 2-2, 5-1, 13-2, 14-1 |

## Errors found in the notes

Full rows (written, correct, impact) are in each lecture file. Every correction is asserted in `verify/<id>.py`.

| Lecture | Page | Impact | Problem |
|---|---|---|---|
| [13-1](13-1.md) | 12 | High | Final $P$ has $(2,1)$-entry $	frac13$; correct is $-	frac13$. As written, $PDP^T 
e A$. |
| [10-2](10-2.md) | 15 | Medium | Steady-state theorem stated for every Markov matrix; needs a *regular* one. Counterexamples: $I_2$ and $\begin{bmatrix}0&1\\1&0\end{bmatrix}$. |
| [13-1](13-1.md) | 8 | Low | Characteristic polynomial missing a minus sign. Eigenvalues unaffected. |
| [6-2](6-2.md) | 4 | Low | $A$ recopied with $(2,3)$-entry $-2$ instead of $2$. Answer $\det 2A = 320$ still right. |
| [1-1](1-1.md) | 7 | Low | $(0,4)$ and $(0,-1)$ labeled x-intercepts; they are y-intercepts. |
| [11-1](11-1.md) | 19 | Low | Orthogonality check uses $-\operatorname{proj}_Lec y$ instead of $\operatorname{proj}_Lec y$. Conclusion still right. |
| [12-3](12-3.md) | 7 | Low | Error vector written $(-1,2,1)$; $ec b - A\hat x = (1,-2,1)$. Value $\sqrt6$ still right. |
| [13-2](13-2.md) | 11 | Low | Singular values called the ellipse's axis lengths; they are the semi-axis lengths. |
| [8-2](8-2.md) | 4 | Low | Product for $ec v$ labeled $Aec u$. |
| [8-2](8-2.md) | 3 | None | Prose typo "other that". |
