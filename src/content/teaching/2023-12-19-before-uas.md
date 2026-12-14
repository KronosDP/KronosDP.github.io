---
title: Proof of Inverse Existence for A^TA
slug: 2023-12-19-before-uas
lang: en
type: Course Material
venue: University of Indonesia
course: Linear Algebra
date: 2023-12-19 22:44:30 +0700
excerpt: "A worked proof that A-transpose-A is invertible when A has full column rank."
tags:
  - Linear Algebra
  - Matrix
  - Vector Space
  - Linear Independence
  - Orthogonal Complements
  - Null Space
  - Theorem Proof
  - Mathematics
  - Transpose of a Matrix
  - Invertible Matrix
---


## Theorem 6.4.3

If $ A $ is a real $ m \times n $ matrix, then the following are equivalent.

(a) The column vectors of $ A $ are linearly independent.

(b) $ A^TA $ is invertible.

## Proof

We will prove both directions.

### (a) ⇒ (b) {#a-â-b}

Assume that the column vectors of $ A $ are linearly independent.

The matrix $ A^TA $ has size $ n \times n $.

To prove that $ A^TA $ is invertible, show that $ A^TA\vec{x} = \vec{0} $ has only the trivial solution.

If $ \vec{x} $ is a solution of $ A^TA\vec{x} = \vec{0} $, then $ A\vec{x} $ is in the null space of $ A^T $ and also in the column space of $ A $.

By [Theorem 4.8.7(b)](#theorem-487b), the null space of $ A^T $ and the column space of $ A $ are orthogonal complements.

The vector $A\vec{x}$ belongs to both spaces, so it is orthogonal to itself. Its squared length is therefore $(A\vec{x})^T(A\vec{x})=0$, which gives $A\vec{x}=\vec{0}$.

Since $ A $ is assumed to have linearly independent column vectors, the only solution to $ A\vec{x} = \vec{0} $ is $ \vec{x} = \vec{0} $.

### (b) ⇒ (a) {#b-â-a}

Assume that $ A^TA $ is invertible. We want to show that the column vectors of $ A $ are linearly independent.

Consider the linear combination $c_1\vec{a}_1 + c_2\vec{a}_2 + \cdots + c_n\vec{a}_n = \vec{0}$, where $\vec{a}_i$ is the $i$-th column of $A$. Collect the coefficients in the vector $\vec{c}=(c_1,\ldots,c_n)^T$. The equation becomes $A\vec{c}=\vec{0}$.

Multiplying by $A^T$ gives $A^TA\vec{c}=\vec{0}$. Since $A^TA$ is invertible, $\vec{c}=\vec{0}$. Thus $A\vec{c}=\vec{0}$ has only the trivial solution, and [Theorem 6.2.4(b)](#theorem-624b) gives the linear independence of the columns of $A$.

Therefore, we have shown both (a) ⇒ (b) and (b) ⇒ (a), and the two statements are equivalent.

## Theorem 4.8.7(b):

If $A$ is a matrix, then the null space of $A^T$ and the column space of $A$ are orthogonal complements.

**Proof:**
Let $\vec{v}$ be a vector in the null space of $A^T$, i.e., $A^T \vec{v} = \vec{0}$. This means that $\vec{v}$ is orthogonal to every row vector of $A^T$.

Since the rows of $A^T$ are the columns of $A$, $\vec{v}$ is orthogonal to every column vector of $A$. Thus, $\vec{v}$ is in the orthogonal complement of the column space of $A$.

Conversely, let $\vec{w}$ be in the orthogonal complement of the column space of $A$. This means that $\vec{w}$ is orthogonal to every column vector of $A$.

Since the columns of $A$ are the rows of $A^T$, $\vec{w}$ is orthogonal to every row vector of $A^T$. Hence, $\vec{w}$ is in the null space of $A^T$.

Therefore, the null space of $A^T$ and the column space of $A$ are orthogonal complements.

## Theorem 6.2.4(b)

If $A$ is a matrix and $A\vec{x} = \vec{0}$ has only the trivial solution, then the columns of $A$ are linearly independent.

**Proof:**
Assume that $A\vec{x} = \vec{0}$ has only the trivial solution. Suppose $c_1 \vec{v}_1 + c_2 \vec{v}_2 + \ldots + c_n \vec{v}_n = \vec{0}$, where $\vec{v}_i$ is the $i$-th column of $A$. With $\vec{x}=(c_1,\ldots,c_n)^T$, this is exactly $A\vec{x}=\vec{0}$.

Since $A\vec{x} = \vec{0}$ has only the trivial solution, we must have $c_1 = c_2 = \ldots = c_n = 0$. Thus, the columns of $A$ are linearly independent.


