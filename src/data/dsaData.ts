export interface DsaExercise {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DsaTopic {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  timeComplexity: string;
  spaceComplexity: string;
  summary: string;
  explanation: string[];
  codeSnippet: string;
  visualizerType: 'array' | 'stack' | 'queue' | 'search' | 'sort' | 'tree' | 'graph' | 'none';
  exercises: DsaExercise[];
}

export const DSA_TOPICS: DsaTopic[] = [
  {
    id: 'dsa-arrays',
    title: 'Arrays',
    difficulty: 'Beginner',
    timeComplexity: 'Access O(1) · Search O(n) · Insert/Delete O(n)',
    spaceComplexity: 'O(n)',
    summary: 'Contiguous indexed collection enabling constant-time element lookup.',
    explanation: [
      'Elements sit side by side in memory, so address = base + index × elementSize.',
      'Inserting or deleting in the middle requires shifting subsequent elements, costing O(n).',
      'Common student patterns: prefix sums, sliding window, and two pointers.',
    ],
    codeSnippet: `function twoSumSorted(nums: number[], target: number): [number, number] | null {
  let left = 0, right = nums.length - 1;
  while (left < right) {
    const sum = nums[left] + nums[right];
    if (sum === target) return [left, right];
    if (sum < target) left++;
    else right--;
  }
  return null;
}`,
    visualizerType: 'array',
    exercises: [
      {
        id: 'dsa-arr-1',
        prompt: 'What is the time complexity to access arr[450] in an array of 10,000 numbers?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
        correctIndex: 0,
        explanation: 'Direct memory offset arithmetic computes the address in constant O(1) time.',
      },
    ],
  },
  {
    id: 'dsa-strings',
    title: 'Strings',
    difficulty: 'Beginner',
    timeComplexity: 'Access O(1) · Concatenation O(n)',
    spaceComplexity: 'O(n)',
    summary: 'Sequences of characters used for pattern matching, parsing, and frequency counting.',
    explanation: [
      'In JavaScript, Python, and Java, strings are immutable—building strings inside loops should use an array buffer or StringBuilder.',
      'Frequency maps (26-length arrays for lowercase English letters) solve anagram problems in O(n) time and O(1) space.',
    ],
    codeSnippet: `function isPalindrome(s: string): boolean {
  const clean = s.toLowerCase().replace(/[^a-z0-9]/g, '');
  let l = 0, r = clean.length - 1;
  while (l < r) {
    if (clean[l++] !== clean[r--]) return false;
  }
  return true;
}`,
    visualizerType: 'none',
    exercises: [
      {
        id: 'dsa-str-1',
        prompt: 'Checking whether two strings of length n are anagrams using a fixed character frequency array takes:',
        options: ['O(n log n)', 'O(n)', 'O(n²)', 'O(1)'],
        correctIndex: 1,
        explanation: 'Counting each character once takes linear O(n) time.',
      },
    ],
  },
  {
    id: 'dsa-searching',
    title: 'Searching',
    difficulty: 'Beginner',
    timeComplexity: 'Linear O(n) · Binary O(log n)',
    spaceComplexity: 'O(1) iterative',
    summary: 'Locate target values using Linear Search or divide-and-conquer Binary Search.',
    explanation: [
      'Linear search inspects elements sequentially and works on unsorted arrays.',
      'Binary search halves the remaining search interval each step, requiring sorted order.',
    ],
    codeSnippet: `function binarySearch(arr: number[], target: number): number {
  let low = 0, high = arr.length - 1;
  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`,
    visualizerType: 'search',
    exercises: [
      {
        id: 'dsa-src-1',
        prompt: 'Which precondition is strictly required before applying standard Binary Search?',
        options: ['All elements must be positive', 'Array must be sorted', 'Length must be a power of 2', 'No duplicate values allowed'],
        correctIndex: 1,
        explanation: 'Binary search relies on monotonic sorted order to discard half of the array safely.',
      },
    ],
  },
  {
    id: 'dsa-sorting',
    title: 'Sorting',
    difficulty: 'Intermediate',
    timeComplexity: 'Bubble/Insertion O(n²) · Merge/Quick O(n log n)',
    spaceComplexity: 'Merge O(n) · Insertion O(1)',
    summary: 'Arrange records in order using comparison-based sorting algorithms.',
    explanation: [
      'Insertion Sort is fast for nearly-sorted or small inputs and runs in-place.',
      'Merge Sort guarantees O(n log n) worst-case time by recursively splitting and merging sorted halves.',
    ],
    codeSnippet: `function bubbleSort(arr: number[]): number[] {
  const a = [...arr];
  for (let i = 0; i < a.length - 1; i++) {
    let swapped = false;
    for (let j = 0; j < a.length - 1 - i; j++) {
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        swapped = true;
      }
    }
    if (!swapped) break;
  }
  return a;
}`,
    visualizerType: 'sort',
    exercises: [
      {
        id: 'dsa-srt-1',
        prompt: 'Which sorting algorithm guarantees O(n log n) worst-case time complexity?',
        options: ['Bubble Sort', 'Selection Sort', 'Merge Sort', 'Insertion Sort'],
        correctIndex: 2,
        explanation: 'Merge Sort always divides the array in half and merges in linear time: O(n log n).',
      },
    ],
  },
  {
    id: 'dsa-stacks',
    title: 'Stacks',
    difficulty: 'Beginner',
    timeComplexity: 'Push O(1) · Pop O(1) · Peek O(1)',
    spaceComplexity: 'O(n)',
    summary: 'Last-In, First-Out (LIFO) linear structure powering undo history and expression parsing.',
    explanation: [
      'Only the top element is accessible at any moment.',
      'Used in balanced parentheses validation, browser back stacks, and function call frames.',
    ],
    codeSnippet: `function isBalancedBrackets(expr: string): boolean {
  const stack: string[] = [];
  const pairs: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  for (const ch of expr) {
    if ('([{'.includes(ch)) stack.push(ch);
    else if (pairs[ch] && stack.pop() !== pairs[ch]) return false;
  }
  return stack.length === 0;
}`,
    visualizerType: 'stack',
    exercises: [
      {
        id: 'dsa-stk-1',
        prompt: 'If values 10, 20, 30 are pushed onto a stack and one pop occurs, what is at the top?',
        options: ['10', '20', '30', 'Empty'],
        correctIndex: 1,
        explanation: 'Popping removes 30 (last in), leaving 20 on top.',
      },
    ],
  },
  {
    id: 'dsa-queues',
    title: 'Queues',
    difficulty: 'Beginner',
    timeComplexity: 'Enqueue O(1) · Dequeue O(1)',
    spaceComplexity: 'O(n)',
    summary: 'First-In, First-Out (FIFO) structure used in scheduling and Breadth-First Search.',
    explanation: [
      'Items enter at the rear (enqueue) and leave from the front (dequeue).',
      'Circular buffers or linked lists prevent O(n) array shifting on dequeue.',
    ],
    codeSnippet: `class SimpleQueue<T> {
  private items: T[] = [];
  enqueue(val: T) { this.items.push(val); }
  dequeue(): T | undefined { return this.items.shift(); }
  peek(): T | undefined { return this.items[0]; }
}`,
    visualizerType: 'queue',
    exercises: [
      {
        id: 'dsa-que-1',
        prompt: 'Which graph traversal algorithm relies on a Queue?',
        options: ['Depth-First Search (DFS)', 'Breadth-First Search (BFS)', 'Binary Search', 'Quick Sort'],
        correctIndex: 1,
        explanation: 'BFS visits nodes level by level using a FIFO queue.',
      },
    ],
  },
  {
    id: 'dsa-linked-lists',
    title: 'Linked Lists',
    difficulty: 'Intermediate',
    timeComplexity: 'Insert at Head O(1) · Search O(n)',
    spaceComplexity: 'O(n)',
    summary: 'Node-based dynamic chain where each node holds data and a reference to the next node.',
    explanation: [
      'Unlike arrays, linked lists do not require contiguous memory.',
      'Reversing a singly linked list in-place uses three pointers: prev, curr, and next.',
    ],
    codeSnippet: `interface ListNode { val: number; next: ListNode | null; }
function reverseList(head: ListNode | null): ListNode | null {
  let prev: ListNode | null = null, curr = head;
  while (curr) {
    const next = curr.next;
    curr.next = prev;
    prev = curr;
    curr = next;
  }
  return prev;
}`,
    visualizerType: 'none',
    exercises: [
      {
        id: 'dsa-ll-1',
        prompt: 'Inserting a node at the head of a singly linked list (with head pointer) takes:',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
        correctIndex: 0,
        explanation: 'Pointing newNode.next = head and updating head takes constant time.',
      },
    ],
  },
  {
    id: 'dsa-trees',
    title: 'Trees',
    difficulty: 'Intermediate',
    timeComplexity: 'BST Search O(h) · Balanced O(log n)',
    spaceComplexity: 'O(h) recursion stack',
    summary: 'Hierarchical acyclic graphs with a root node, parent-child links, and traversals.',
    explanation: [
      'Inorder traversal (Left → Root → Right) of a Binary Search Tree yields sorted values.',
      'Preorder copies structure; Postorder is ideal for deleting or evaluating expression trees.',
    ],
    codeSnippet: `interface TreeNode { val: number; left: TreeNode | null; right: TreeNode | null; }
function inorder(root: TreeNode | null, out: number[] = []): number[] {
  if (!root) return out;
  inorder(root.left, out);
  out.push(root.val);
  inorder(root.right, out);
  return out;
}`,
    visualizerType: 'tree',
    exercises: [
      {
        id: 'dsa-tr-1',
        prompt: 'Which traversal prints keys of a Binary Search Tree in ascending sorted order?',
        options: ['Preorder', 'Inorder', 'Postorder', 'Level-order'],
        correctIndex: 1,
        explanation: 'Inorder visits Left subtree (< root), Root, then Right subtree (> root).',
      },
    ],
  },
  {
    id: 'dsa-graphs',
    title: 'Graphs',
    difficulty: 'Advanced',
    timeComplexity: 'BFS / DFS O(V + E)',
    spaceComplexity: 'O(V + E) adjacency list',
    summary: 'Networks of vertices and edges modeling routes, dependencies, and connections.',
    explanation: [
      'Adjacency lists save memory on sparse graphs compared to V×V matrices.',
      'Always maintain a visited set to avoid infinite loops in cyclic graphs.',
    ],
    codeSnippet: `function bfs(adj: Record<string, string[]>, start: string): string[] {
  const visited = new Set<string>([start]);
  const queue = [start], order: string[] = [];
  while (queue.length > 0) {
    const node = queue.shift()!;
    order.push(node);
    for (const neighbor of adj[node] || []) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
      }
    }
  }
  return order;
}`,
    visualizerType: 'graph',
    exercises: [
      {
        id: 'dsa-gr-1',
        prompt: 'What is the time complexity of BFS on a graph with V vertices and E edges using an adjacency list?',
        options: ['O(V)', 'O(E)', 'O(V + E)', 'O(V × E)'],
        correctIndex: 2,
        explanation: 'Each vertex is enqueued once and each edge is inspected at most twice: O(V + E).',
      },
    ],
  },
  {
    id: 'dsa-recursion',
    title: 'Recursion',
    difficulty: 'Intermediate',
    timeComplexity: 'Depends on recurrence relation',
    spaceComplexity: 'O(depth) call stack',
    summary: 'Solving problems by breaking them into smaller self-similar subproblems with a base case.',
    explanation: [
      'Every recursive function needs a terminating base case and progress toward it.',
      'Memoization caches overlapping subproblems to convert exponential trees into polynomial time.',
    ],
    codeSnippet: `function fibMemo(n: number, memo: Record<number, number> = {}): number {
  if (n <= 1) return n;
  if (memo[n] !== undefined) return memo[n];
  memo[n] = fibMemo(n - 1, memo) + fibMemo(n - 2, memo);
  return memo[n];
}`,
    visualizerType: 'none',
    exercises: [
      {
        id: 'dsa-rec-1',
        prompt: 'What happens if a recursive function lacks a reachable base case?',
        options: ['Returns 0 automatically', 'Runs in O(1)', 'Stack overflow error', 'Converts to a queue'],
        correctIndex: 2,
        explanation: 'Unbounded recursive calls exhaust the call stack memory.',
      },
    ],
  },
  {
    id: 'dsa-algorithms',
    title: 'Algorithms',
    difficulty: 'Advanced',
    timeComplexity: 'Greedy / DP / Divide & Conquer',
    spaceComplexity: 'Varies by strategy',
    summary: 'Core algorithmic paradigms: Greedy choice, Divide & Conquer, and Dynamic Programming.',
    explanation: [
      'Greedy algorithms make the locally optimal choice at each step (e.g., Activity Selection).',
      'Dynamic Programming stores subproblem answers bottom-up or top-down when greedy fails.',
    ],
    codeSnippet: `function maxSubarraySum(nums: number[]): number {
  let best = nums[0], current = nums[0];
  for (let i = 1; i < nums.length; i++) {
    current = Math.max(nums[i], current + nums[i]);
    best = Math.max(best, current);
  }
  return best;
}`,
    visualizerType: 'none',
    exercises: [
      {
        id: 'dsa-alg-1',
        prompt: "Kadane's Algorithm solves Maximum Subarray Sum in what time complexity?",
        options: ['O(n²)', 'O(n log n)', 'O(n)', 'O(1)'],
        correctIndex: 2,
        explanation: 'Kadane’s Algorithm scans the array in a single linear pass: O(n).',
      },
    ],
  },
];
