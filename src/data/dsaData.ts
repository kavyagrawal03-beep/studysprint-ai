export interface DsaExercise {
  id: string;
  difficultyLabel?: 'Easy' | 'Medium' | 'Hard';
  prompt: string;
  options: string[];
  correctIndex: number;
  hint?: string;
  explanation: string;
}

export type DsaVisualizerType =
  | 'array'
  | 'strings'
  | 'search'
  | 'sort'
  | 'stack'
  | 'queue'
  | 'linked_list'
  | 'tree'
  | 'graph'
  | 'recursion'
  | 'algorithms';

export interface DsaTopic {
  id: string;
  order: number;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  timeComplexity: string;
  spaceComplexity: string;
  summary: string;
  prerequisites: string[];
  learningObjectives: string[];
  keyTerms: { term: string; meaning: string }[];
  explanation: string[];
  realWorldApps: string[];
  advantages: string[];
  disadvantages: string[];
  commonMistakes: string[];
  codeSnippet: string;
  pythonSnippet: string;
  visualizerType: DsaVisualizerType;
  exercises: DsaExercise[];
}

export const DSA_TOPICS: DsaTopic[] = [
  {
    id: 'dsa-arrays',
    order: 1,
    title: 'Arrays',
    difficulty: 'Beginner',
    timeComplexity: 'Access O(1) · Search O(n) · Insert/Delete O(n)',
    spaceComplexity: 'O(n)',
    summary: 'Contiguous indexed collection enabling constant-time element lookup by offset.',
    prerequisites: ['Variables & Loops', 'Zero-based indexing'],
    learningObjectives: [
      'Understand why arr[i] resolves in O(1) via base + index × size',
      'Distinguish static contiguous arrays from dynamic resizable arrays',
      'Apply Two-Pointer and Prefix-Sum techniques cleanly',
    ],
    keyTerms: [
      { term: 'Contiguous Memory', meaning: 'Elements stored sequentially side-by-side in RAM.' },
      { term: 'Two Pointers', meaning: 'Using two indices (left & right) to scan in O(n) time.' },
      { term: 'Prefix Sum', meaning: 'Precomputed cumulative array enabling O(1) range sum queries.' },
    ],
    explanation: [
      'Elements sit side by side in memory, so address = base + index × elementSize.',
      'Inserting or deleting in the middle requires shifting subsequent elements, costing O(n).',
      'Common student patterns: prefix sums, sliding window, and two pointers.',
    ],
    realWorldApps: ['Image pixel matrices', 'Audio sample buffers', 'Database column pages', 'Lookup tables'],
    advantages: ['Instant O(1) random access', 'High CPU cache locality', 'Low memory overhead per element'],
    disadvantages: ['Costly O(n) middle insertions/deletions', 'Fixed capacity unless dynamically reallocated'],
    commonMistakes: [
      'Off-by-one loops accessing index arr.length instead of arr.length - 1',
      'Mutating array elements while iterating forward without adjusting index',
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
    pythonSnippet: `def two_sum_sorted(nums, target):
    left, right = 0, len(nums) - 1
    while left < right:
        s = nums[left] + nums[right]
        if s == target:
            return (left, right)
        if s < target:
            left += 1
        else:
            right -= 1
    return None`,
    visualizerType: 'array',
    exercises: [
      {
        id: 'dsa-arr-1',
        difficultyLabel: 'Easy',
        prompt: 'What is the time complexity to access arr[450] in an array of 10,000 numbers?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
        correctIndex: 0,
        hint: 'Memory location is computed directly with arithmetic, not traversal.',
        explanation: 'Direct memory offset arithmetic computes the address in constant O(1) time.',
      },
      {
        id: 'dsa-arr-2',
        difficultyLabel: 'Medium',
        prompt: 'Which technique answers arbitrary range sum queries sum(l..r) in O(1) after O(n) setup?',
        options: ['Bubble Sort', 'Prefix Sum Array', 'Selection Scan', 'Linear Search'],
        correctIndex: 1,
        hint: 'Subtract cumulative sums at boundaries.',
        explanation: 'Prefix sum P[r+1] - P[l] computes any subarray sum in O(1) time.',
      },
      {
        id: 'dsa-arr-3',
        difficultyLabel: 'Hard',
        prompt: 'Inserting a new item at index 0 of an array with n items shifts how many elements?',
        options: ['0 elements', '1 element', 'log(n) elements', 'All n elements'],
        correctIndex: 3,
        hint: 'Every existing element moves one slot to the right.',
        explanation: 'Every element from index 0..n-1 shifts right by 1, taking O(n) time.',
      },
    ],
  },
  {
    id: 'dsa-strings',
    order: 2,
    title: 'Strings',
    difficulty: 'Beginner',
    timeComplexity: 'Access O(1) · Concatenation O(n)',
    spaceComplexity: 'O(n)',
    summary: 'Character sequences powering text parsing, palindromes, pattern matching, and hashing.',
    prerequisites: ['Arrays', 'ASCII / Unicode basics'],
    learningObjectives: [
      'Understand string immutability and why naive += concatenation in loops is O(n²)',
      'Solve anagram and palindrome problems using frequency maps & two pointers',
    ],
    keyTerms: [
      { term: 'Immutability', meaning: 'Characters cannot be modified in place; edits produce a new string.' },
      { term: 'Frequency Map', meaning: 'Count occurrences of each character for O(n) anagram checks.' },
    ],
    explanation: [
      'In JavaScript, Python, and Java, strings are immutable—building strings inside loops should use an array buffer or join().',
      'Frequency maps (26-length arrays for lowercase English letters) solve anagram problems in O(n) time and O(1) space.',
    ],
    realWorldApps: ['Search autocomplete', 'DNA sequence matching', 'Spellcheckers', 'Code lexers & parsers'],
    advantages: ['Compact UTF-16/UTF-8 representation', 'Rich built-in pattern & slice operations'],
    disadvantages: ['Immutability creates copies on repeated edits', 'Substrings allocate new buffers'],
    commonMistakes: [
      'Using res += char inside a loop instead of collecting parts into an array and calling join("")',
      'Forgetting case normalization or punctuation stripping when checking palindromes',
    ],
    codeSnippet: `function isPalindrome(s: string): boolean {
  const clean = s.toLowerCase().replace(/[^a-z0-9]/g, '');
  let l = 0, r = clean.length - 1;
  while (l < r) {
    if (clean[l++] !== clean[r--]) return false;
  }
  return true;
}`,
    pythonSnippet: `def is_palindrome(s: str) -> bool:
    clean = [ch.lower() for ch in s if ch.isalnum()]
    l, r = 0, len(clean) - 1
    while l < r:
        if clean[l] != clean[r]:
            return False
        l += 1
        r -= 1
    return True`,
    visualizerType: 'strings',
    exercises: [
      {
        id: 'dsa-str-1',
        difficultyLabel: 'Easy',
        prompt: 'Checking whether two strings of length n are anagrams using a fixed character frequency array takes:',
        options: ['O(n log n)', 'O(n)', 'O(n²)', 'O(1)'],
        correctIndex: 1,
        hint: 'Pass once through each string and increment/decrement counts.',
        explanation: 'Counting each character once takes linear O(n) time.',
      },
      {
        id: 'dsa-str-2',
        difficultyLabel: 'Medium',
        prompt: 'Appending 1 character n times using s = s + ch on immutable strings costs:',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
        correctIndex: 3,
        hint: 'Each concatenation copies 1 + 2 + ... + n characters.',
        explanation: 'Copying growing prefixes 1+2+...+n times sums to O(n²). Use list/array join instead.',
      },
      {
        id: 'dsa-str-3',
        difficultyLabel: 'Hard',
        prompt: 'How many extra characters are stored by a 26-slot lowercase frequency counter as n grows to 1 million?',
        options: ['26 (O(1) space)', 'n (O(n) space)', '26n', 'log2(n)'],
        correctIndex: 0,
        hint: 'Alphabet size does not grow with input length n.',
        explanation: 'Fixed alphabet size 26 makes auxiliary space O(1).',
      },
    ],
  },
  {
    id: 'dsa-searching',
    order: 3,
    title: 'Searching',
    difficulty: 'Beginner',
    timeComplexity: 'Linear O(n) · Binary O(log n)',
    spaceComplexity: 'O(1) iterative',
    summary: 'Locate targets cleanly using Linear Scan or divide-and-conquer Binary Search.',
    prerequisites: ['Arrays', 'Sorted order concepts'],
    learningObjectives: [
      'Compare O(n) Linear Search vs O(log n) Binary Search',
      'Write overflow-safe mid = low + Math.floor((high - low) / 2)',
    ],
    keyTerms: [
      { term: 'Search Space', meaning: 'Current [low, high] interval where target may exist.' },
      { term: 'Invariant', meaning: 'Monotonic condition maintained each step when halving range.' },
    ],
    explanation: [
      'Linear search inspects elements sequentially and works on unsorted arrays.',
      'Binary search halves the remaining search interval each step, requiring sorted order.',
    ],
    realWorldApps: ['Dictionary word lookup', 'Database B-Tree index search', 'Git bisect regression hunting'],
    advantages: ['Binary search checks 1 billion items in <= 30 steps', 'Iterative binary search uses O(1) extra space'],
    disadvantages: ['Binary search strictly requires pre-sorted monotonic order or predicate'],
    commonMistakes: [
      'Using while (low < high) instead of while (low <= high) when returning exact matches, missing 1-element ranges',
      'Infinite loop when failing to update low = mid + 1 or high = mid - 1',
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
    pythonSnippet: `def binary_search(arr, target):
    low, high = 0, len(arr) - 1
    while low <= high:
        mid = low + (high - low) // 2
        if arr[mid] == target:
            return mid
        if arr[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1`,
    visualizerType: 'search',
    exercises: [
      {
        id: 'dsa-src-1',
        difficultyLabel: 'Easy',
        prompt: 'Which precondition is strictly required before applying standard Binary Search?',
        options: ['All elements must be positive', 'Array must be sorted', 'Length must be a power of 2', 'No duplicate values allowed'],
        correctIndex: 1,
        hint: 'Comparing mid only tells us which half is safe if elements are ordered.',
        explanation: 'Binary search relies on monotonic sorted order to discard half of the array safely.',
      },
      {
        id: 'dsa-src-2',
        difficultyLabel: 'Medium',
        prompt: 'Maximum comparisons needed by Binary Search on a sorted list of 1,000,000 items is roughly:',
        options: ['20', '100', '1,000', '500,000'],
        correctIndex: 0,
        hint: '2^10 ≈ 1,000, so 2^20 ≈ 1,000,000.',
        explanation: 'log2(1,000,000) ≈ 19.93, so at most 20 comparisons.',
      },
      {
        id: 'dsa-src-3',
        difficultyLabel: 'Hard',
        prompt: 'Why is mid = low + ((high - low) >> 1) preferred over (low + high) / 2 in strongly typed languages?',
        options: ['Avoids integer overflow when low + high > INT_MAX', 'Doubles sorting speed', 'Handles unsorted arrays', 'Avoids negative indices'],
        correctIndex: 0,
        hint: 'Adding two large positive integers before dividing can wrap around.',
        explanation: '(high - low) stays safely within bounds before adding to low.',
      },
    ],
  },
  {
    id: 'dsa-sorting',
    order: 4,
    title: 'Sorting',
    difficulty: 'Intermediate',
    timeComplexity: 'Bubble/Insertion O(n²) · Merge/Quick O(n log n)',
    spaceComplexity: 'Merge O(n) · Insertion O(1)',
    summary: 'Arrange elements into order using elementary O(n²) and divide-and-conquer O(n log n) sorts.',
    prerequisites: ['Arrays', 'Recursion basics'],
    learningObjectives: [
      'Understand swapping & invariants in Bubble/Insertion Sort',
      'Compare stability, worst-case guarantees, and in-place memory tradeoffs',
    ],
    keyTerms: [
      { term: 'Stable Sort', meaning: 'Preserves original relative order of equal keys.' },
      { term: 'In-Place Sort', meaning: 'Uses O(1) or O(log n) auxiliary memory without full array copy.' },
    ],
    explanation: [
      'Insertion Sort is fast for nearly-sorted or small inputs and runs in-place in O(1) space.',
      'Merge Sort guarantees O(n log n) worst-case time by recursively splitting and merging sorted halves.',
    ],
    realWorldApps: ['Leaderboard ranking', 'E-commerce price/rating sorting', 'Pre-step for Binary Search'],
    advantages: ['Enables O(log n) search and duplicate grouping', 'Merge Sort preserves stability'],
    disadvantages: ['Comparison sorts cannot beat Ω(n log n) general lower bound'],
    commonMistakes: [
      'Forgetting early-exit flag in Bubble Sort on already sorted arrays',
      'Choosing Merge Sort without accounting for O(n) extra array allocation',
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
    pythonSnippet: `def bubble_sort(arr):
    a = arr[:]
    for i in range(len(a) - 1):
        swapped = False
        for j in range(len(a) - 1 - i):
            if a[j] > a[j + 1]:
                a[j], a[j + 1] = a[j + 1], a[j]
                swapped = True
        if not swapped:
            break
    return a`,
    visualizerType: 'sort',
    exercises: [
      {
        id: 'dsa-srt-1',
        difficultyLabel: 'Easy',
        prompt: 'Which sorting algorithm guarantees O(n log n) worst-case time complexity?',
        options: ['Bubble Sort', 'Selection Sort', 'Merge Sort', 'Insertion Sort'],
        correctIndex: 2,
        hint: 'Think of balanced divide-and-conquer splitting.',
        explanation: 'Merge Sort always divides the array in half and merges in linear time: O(n log n).',
      },
      {
        id: 'dsa-srt-2',
        difficultyLabel: 'Medium',
        prompt: 'Which algorithm runs fastest on an already sorted array (with early optimization)?',
        options: ['Selection Sort O(n²)', 'Insertion Sort O(n)', 'Random Quick Sort', 'Heap Sort'],
        correctIndex: 1,
        hint: 'Only 1 comparison per adjacent pair occurs when sorted.',
        explanation: 'Insertion sort verifies each element >= predecessor in a single O(n) pass.',
      },
      {
        id: 'dsa-srt-3',
        difficultyLabel: 'Hard',
        prompt: 'Quick Sort degrades to O(n²) worst-case time when:',
        options: ['Array size is even', 'Pivot repeatedly picks the smallest or largest element', 'Numbers are negative', 'Merge step fails'],
        correctIndex: 1,
        hint: 'Partition produces splits of size 0 and n - 1.',
        explanation: 'Unbalanced partitions (already sorted + fixed first/last pivot) cause n recursive levels.',
      },
    ],
  },
  {
    id: 'dsa-stacks',
    order: 5,
    title: 'Stacks',
    difficulty: 'Beginner',
    timeComplexity: 'Push O(1) · Pop O(1) · Peek O(1)',
    spaceComplexity: 'O(n)',
    summary: 'Last-In, First-Out (LIFO) linear structure powering undo history, parsers, and call frames.',
    prerequisites: ['Arrays or Linked Lists'],
    learningObjectives: [
      'Trace push, pop, and peek LIFO order accurately',
      'Recognize bracket matching and expression evaluation patterns',
    ],
    keyTerms: [
      { term: 'LIFO', meaning: 'Last-In, First-Out: newest item is always removed first.' },
      { term: 'Underflow', meaning: 'Attempting to pop or peek from an empty stack.' },
    ],
    explanation: [
      'Only the top element is accessible at any moment.',
      'Used in balanced parentheses validation, browser back stacks, and function call frames.',
    ],
    realWorldApps: ['Undo/Redo editor stack', 'Browser Back button history', 'CPU call stack', 'Postfix calculator'],
    advantages: ['Strict O(1) push/pop operations', 'Naturally models nested scope and backtracking'],
    disadvantages: ['No O(1) random access to middle elements'],
    commonMistakes: [
      'Popping without checking if stack.length === 0 first',
      'Returning true for balanced brackets when opening brackets remain unpopped on stack',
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
    pythonSnippet: `def is_balanced_brackets(expr: str) -> bool:
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    for ch in expr:
        if ch in '([{':
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return len(stack) == 0`,
    visualizerType: 'stack',
    exercises: [
      {
        id: 'dsa-stk-1',
        difficultyLabel: 'Easy',
        prompt: 'If values 10, 20, 30 are pushed onto a stack and one pop occurs, what is at the top?',
        options: ['10', '20', '30', 'Empty'],
        correctIndex: 1,
        hint: 'LIFO removes the last pushed number first.',
        explanation: 'Popping removes 30 (last in), leaving 20 on top.',
      },
      {
        id: 'dsa-stk-2',
        difficultyLabel: 'Medium',
        prompt: 'What is the postfix evaluation result of "5 3 + 2 *" using a stack?',
        options: ['11', '16', '13', '30'],
        correctIndex: 1,
        hint: 'Evaluate 5 + 3 first, then multiply by 2.',
        explanation: 'Push 5, 3 -> "+" yields 8 -> push 2 -> "*" yields 16.',
      },
      {
        id: 'dsa-stk-3',
        difficultyLabel: 'Hard',
        prompt: 'For input "(([]", why would omitting return stack.length === 0 fail?',
        options: ['Memory leaks immediately', 'Unclosed opening brackets remain on stack', 'Pairs dictionary breaks', 'Causes infinite loop'],
        correctIndex: 1,
        hint: 'No closing mismatch occurred, yet brackets never closed.',
        explanation: 'Every opening bracket matched properly on pop must leave an empty stack at the end.',
      },
    ],
  },
  {
    id: 'dsa-queues',
    order: 6,
    title: 'Queues',
    difficulty: 'Beginner',
    timeComplexity: 'Enqueue O(1) · Dequeue O(1)',
    spaceComplexity: 'O(n)',
    summary: 'First-In, First-Out (FIFO) structure used in fair scheduling and Breadth-First Search.',
    prerequisites: ['Arrays or Linked Lists'],
    learningObjectives: [
      'Trace FIFO enqueue/dequeue operations',
      'Understand why naive array.shift() costs O(n) vs Circular Buffer / Queue O(1)',
    ],
    keyTerms: [
      { term: 'FIFO', meaning: 'First-In, First-Out: earliest item added leaves first.' },
      { term: 'Circular Queue', meaning: 'Wrap-around head/tail modulo indices avoiding element shifting.' },
    ],
    explanation: [
      'Items enter at the rear (enqueue) and leave from the front (dequeue).',
      'Circular buffers or linked lists prevent O(n) array shifting on dequeue.',
    ],
    realWorldApps: ['Print job spooler', 'OS CPU task scheduling', 'Message brokers', 'Graph BFS shortest path'],
    advantages: ['Fair ordering guarantee', 'O(1) operations with circular/linked implementation'],
    disadvantages: ['Array shift() naive implementation degrades to O(n) per dequeue'],
    commonMistakes: [
      'Using array.shift() inside large BFS loops causing O(V²) slowdowns instead of head-index pointers or deque',
      'Confusing LIFO Stack vs FIFO Queue ordering',
    ],
    codeSnippet: `class SimpleQueue<T> {
  private items: T[] = [];
  private head = 0;
  enqueue(val: T) { this.items.push(val); }
  dequeue(): T | undefined {
    if (this.head >= this.items.length) return undefined;
    return this.items[this.head++];
  }
  peek(): T | undefined { return this.items[this.head]; }
}`,
    pythonSnippet: `from collections import deque

q = deque()
q.append(10)      # enqueue O(1)
q.append(20)
front = q.popleft()  # dequeue O(1) -> 10`,
    visualizerType: 'queue',
    exercises: [
      {
        id: 'dsa-que-1',
        difficultyLabel: 'Easy',
        prompt: 'Which graph traversal algorithm relies on a Queue?',
        options: ['Depth-First Search (DFS)', 'Breadth-First Search (BFS)', 'Binary Search', 'Quick Sort'],
        correctIndex: 1,
        hint: 'Explores distance 1, then distance 2, etc.',
        explanation: 'BFS visits nodes level by level using a FIFO queue.',
      },
      {
        id: 'dsa-que-2',
        difficultyLabel: 'Medium',
        prompt: 'In Python, which standard library type gives true O(1) popleft() and append()?',
        options: ['list.pop(0)', 'collections.deque', 'set', 'tuple'],
        correctIndex: 1,
        hint: 'Doubly-ended queue.',
        explanation: 'collections.deque is implemented as a doubly-linked block list supporting O(1) ends.',
      },
      {
        id: 'dsa-que-3',
        difficultyLabel: 'Hard',
        prompt: 'In a circular queue of capacity k with front f and size c, where is the next element inserted?',
        options: ['(f + c) % k', '(f - 1) % k', 'k - 1', 'f / 2'],
        correctIndex: 0,
        hint: 'Wrap rear index around capacity k with modulo.',
        explanation: 'Rear insertion slot is (front + count) % capacity.',
      },
    ],
  },
  {
    id: 'dsa-linked-lists',
    order: 7,
    title: 'Linked Lists',
    difficulty: 'Intermediate',
    timeComplexity: 'Insert at Head O(1) · Search O(n)',
    spaceComplexity: 'O(n)',
    summary: 'Dynamic chain of nodes linked by pointers allowing O(1) splicing without contiguous RAM.',
    prerequisites: ['References / Pointers', 'Arrays'],
    learningObjectives: [
      'Manipulate next references safely during insertion, deletion, and in-place reversal',
      'Compare O(n) index lookup vs O(1) pointer splice',
    ],
    keyTerms: [
      { term: 'Node', meaning: 'Struct storing value plus next (and optionally prev) pointer.' },
      { term: 'Sentinel / Dummy Head', meaning: 'Placeholder node before head simplifying edge-case inserts/deletes.' },
    ],
    explanation: [
      'Unlike arrays, linked lists do not require contiguous memory.',
      'Reversing a singly linked list in-place uses three pointers: prev, curr, and next.',
    ],
    realWorldApps: ['Music playlist next/prev track', 'LRU Cache doubly linked list', 'OS free-memory blocks'],
    advantages: ['O(1) insert/delete when node reference is known', 'No expensive array resizing copies'],
    disadvantages: ['No O(1) indexing (must walk from head)', 'Extra pointer memory per node & lower cache locality'],
    commonMistakes: [
      'Overwriting curr.next before saving const next = curr.next (loses tail of the list!)',
      'Forgetting to handle null head or single-node edge cases',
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
    pythonSnippet: `def reverse_list(head):
    prev, curr = None, head
    while curr:
        nxt = curr.next
        curr.next = prev
        prev = curr
        curr = nxt
    return prev`,
    visualizerType: 'linked_list',
    exercises: [
      {
        id: 'dsa-ll-1',
        difficultyLabel: 'Easy',
        prompt: 'Inserting a node at the head of a singly linked list (with head pointer) takes:',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
        correctIndex: 0,
        hint: 'Only newNode.next and head need updating.',
        explanation: 'Pointing newNode.next = head and updating head takes constant time.',
      },
      {
        id: 'dsa-ll-2',
        difficultyLabel: 'Medium',
        prompt: 'Which two-pointer trick detects a cycle in a linked list using O(1) memory?',
        options: ['Binary split', 'Floyd’s Slow & Fast (Tortoise & Hare)', 'Bubble sweep', 'Prefix sum'],
        correctIndex: 1,
        hint: 'One pointer advances 1 step, the other 2 steps.',
        explanation: 'If a cycle exists, fast laps and meets slow inside the loop in O(n) time, O(1) space.',
      },
      {
        id: 'dsa-ll-3',
        difficultyLabel: 'Hard',
        prompt: 'During in-place reversal, why must next = curr.next run BEFORE curr.next = prev?',
        options: ['Otherwise reference to rest of the list is lost forever', 'Improves CPU cache', 'Frees head node', 'Prevents cycle'],
        correctIndex: 0,
        hint: 'Reassigning curr.next severs the forward link.',
        explanation: 'Saving next preserves traversal access to the unreversed suffix.',
      },
    ],
  },
  {
    id: 'dsa-trees',
    order: 8,
    title: 'Trees',
    difficulty: 'Intermediate',
    timeComplexity: 'BST Search O(h) · Balanced O(log n)',
    spaceComplexity: 'O(h) recursion stack',
    summary: 'Hierarchical acyclic structures powering file systems, DOM trees, and balanced search indices.',
    prerequisites: ['Linked Lists', 'Recursion'],
    learningObjectives: [
      'Execute Preorder, Inorder, Postorder, and Level-order traversals fluently',
      'Understand Binary Search Tree invariant: left < node < right',
    ],
    keyTerms: [
      { term: 'Root & Leaf', meaning: 'Root has no parent; leaf nodes have zero children.' },
      { term: 'Height (h)', meaning: 'Longest path edge count from root down to any leaf.' },
    ],
    explanation: [
      'Inorder traversal (Left → Root → Right) of a Binary Search Tree yields sorted values.',
      'Preorder copies structure; Postorder is ideal for deleting or evaluating expression trees.',
    ],
    realWorldApps: ['HTML DOM tree', 'Folder & file directories', 'Database B-Tree indexes', 'Syntax trees (AST)'],
    advantages: ['O(log n) search/insert/delete when height-balanced', 'Natural hierarchical modeling'],
    disadvantages: ['Unbalanced BST from sorted input degenerates into O(n) chain'],
    commonMistakes: [
      'Checking BST validity only against immediate child instead of full (min, max) ancestor bounds',
      'Null pointer crash when recursing into node.left without checking if (!node)',
    ],
    codeSnippet: `interface TreeNode { val: number; left: TreeNode | null; right: TreeNode | null; }
function inorder(root: TreeNode | null, out: number[] = []): number[] {
  if (!root) return out;
  inorder(root.left, out);
  out.push(root.val);
  inorder(root.right, out);
  return out;
}`,
    pythonSnippet: `def inorder(root, out=None):
    if out is None:
        out = []
    if not root:
        return out
    inorder(root.left, out)
    out.append(root.val)
    inorder(root.right, out)
    return out`,
    visualizerType: 'tree',
    exercises: [
      {
        id: 'dsa-tr-1',
        difficultyLabel: 'Easy',
        prompt: 'Which traversal prints keys of a Binary Search Tree in ascending sorted order?',
        options: ['Preorder', 'Inorder', 'Postorder', 'Level-order'],
        correctIndex: 1,
        hint: 'Visit smaller values (Left), then Node, then larger (Right).',
        explanation: 'Inorder visits Left subtree (< root), Root, then Right subtree (> root).',
      },
      {
        id: 'dsa-tr-2',
        difficultyLabel: 'Medium',
        prompt: 'A binary tree with n nodes always has exactly how many edges?',
        options: ['n', 'n - 1', 'n + 1', '2n'],
        correctIndex: 1,
        hint: 'Every non-root node has exactly one parent edge.',
        explanation: 'All n nodes except the root have 1 incoming parent edge -> n - 1 edges.',
      },
      {
        id: 'dsa-tr-3',
        difficultyLabel: 'Hard',
        prompt: 'Inserting 1, 2, 3, 4, 5 sequentially into an unbalanced BST gives search height:',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctIndex: 2,
        hint: 'Every node only attaches to the right child.',
        explanation: 'Sorted insertion skews an unbalanced BST into a linear O(n) right-leaning chain.',
      },
    ],
  },
  {
    id: 'dsa-graphs',
    order: 9,
    title: 'Graphs',
    difficulty: 'Advanced',
    timeComplexity: 'BFS / DFS O(V + E)',
    spaceComplexity: 'O(V + E) adjacency list',
    summary: 'Networks of vertices and edges modeling maps, social graphs, and dependencies.',
    prerequisites: ['Queues', 'Stacks', 'Trees'],
    learningObjectives: [
      'Represent sparse graphs with Adjacency Lists vs dense graphs with Matrices',
      'Apply BFS for unweighted shortest paths and DFS for connectivity & cycle detection',
    ],
    keyTerms: [
      { term: 'Adjacency List', meaning: 'Map each vertex to its list of connected neighbors.' },
      { term: 'Visited Set', meaning: 'Tracks explored nodes so cyclic edges do not loop forever.' },
    ],
    explanation: [
      'Adjacency lists save memory on sparse graphs compared to V×V matrices.',
      'Always maintain a visited set to avoid infinite loops in cyclic graphs.',
    ],
    realWorldApps: ['GPS shortest-route navigation', 'Social friend graphs', 'Build task dependency DAGs', 'Web crawlers'],
    advantages: ['Models arbitrary many-to-many relationships', 'Adjacency lists scale well for sparse real networks'],
    disadvantages: ['Checking edge (u,v) existence takes O(deg(u)) in lists vs O(1) in matrices'],
    commonMistakes: [
      'Marking node visited when popped instead of when pushed/enqueued in BFS (causes duplicate enqueues!)',
      'Forgetting disconnected components when running full-graph traversal',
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
    pythonSnippet: `from collections import deque

def bfs(adj, start):
    visited = {start}
    q = deque([start])
    order = []
    while q:
        node = q.popleft()
        order.append(node)
        for nxt in adj.get(node, []):
            if nxt not in visited:
                visited.add(nxt)
                q.append(nxt)
    return order`,
    visualizerType: 'graph',
    exercises: [
      {
        id: 'dsa-gr-1',
        difficultyLabel: 'Easy',
        prompt: 'What is the time complexity of BFS on a graph with V vertices and E edges using an adjacency list?',
        options: ['O(V)', 'O(E)', 'O(V + E)', 'O(V × E)'],
        correctIndex: 2,
        hint: 'Each vertex and each edge is processed a constant number of times.',
        explanation: 'Each vertex is enqueued once and each edge is inspected at most twice: O(V + E).',
      },
      {
        id: 'dsa-gr-2',
        difficultyLabel: 'Medium',
        prompt: 'Which traversal finds the minimum-hop shortest path in an unweighted graph?',
        options: ['BFS', 'DFS', 'Bubble Sort', 'Preorder'],
        correctIndex: 0,
        hint: 'Distance increases layer by layer outward from source.',
        explanation: 'BFS visits all nodes at hop distance k before distance k + 1.',
      },
      {
        id: 'dsa-gr-3',
        difficultyLabel: 'Hard',
        prompt: 'Topological Sort is only defined for which class of graphs?',
        options: ['Undirected cyclic graphs', 'Directed Acyclic Graphs (DAGs)', 'Complete graphs', 'Disconnected trees only'],
        correctIndex: 1,
        hint: 'If A depends on B and B depends on A, no valid ordering exists.',
        explanation: 'Cycles make dependency ordering impossible; only DAGs permit topological order.',
      },
    ],
  },
  {
    id: 'dsa-recursion',
    order: 10,
    title: 'Recursion',
    difficulty: 'Intermediate',
    timeComplexity: 'Depends on recurrence relation',
    spaceComplexity: 'O(depth) call stack',
    summary: 'Break problems into smaller self-similar subproblems backed by a strict base case.',
    prerequisites: ['Functions', 'Stacks'],
    learningObjectives: [
      'Identify base cases and shrinking recursive transitions cleanly',
      'Visualize call stack growth & prevent redundant exponential calls with memoization',
    ],
    keyTerms: [
      { term: 'Base Case', meaning: 'Simplest input returned directly without another recursive call.' },
      { term: 'Memoization', meaning: 'Caching subproblem results to avoid recomputing identical inputs.' },
    ],
    explanation: [
      'Every recursive function needs a terminating base case and progress toward it.',
      'Memoization caches overlapping subproblems to convert exponential trees into polynomial time.',
    ],
    realWorldApps: ['Directory tree traversal', 'Divide-and-conquer Merge/Quick Sort', 'JSON parser nesting'],
    advantages: ['Crystal-clear code for trees, permutations, and backtracking'],
    disadvantages: ['Deep recursion risks Stack Overflow and uses O(depth) frame space'],
    commonMistakes: [
      'Missing or unreachable base case triggering Maximum Call Stack Size Exceeded',
      'Writing naive fib(n) without memoization (O(2^n) blowup)',
    ],
    codeSnippet: `function fibMemo(n: number, memo: Record<number, number> = {}): number {
  if (n <= 1) return n;
  if (memo[n] !== undefined) return memo[n];
  memo[n] = fibMemo(n - 1, memo) + fibMemo(n - 2, memo);
  return memo[n];
}`,
    pythonSnippet: `def fib_memo(n, memo=None):
    if memo is None:
        memo = {}
    if n <= 1:
        return n
    if n in memo:
        return memo[n]
    memo[n] = fib_memo(n - 1, memo) + fib_memo(n - 2, memo)
    return memo[n]`,
    visualizerType: 'recursion',
    exercises: [
      {
        id: 'dsa-rec-1',
        difficultyLabel: 'Easy',
        prompt: 'What happens if a recursive function lacks a reachable base case?',
        options: ['Returns 0 automatically', 'Runs in O(1)', 'Stack overflow error', 'Converts to a queue'],
        correctIndex: 2,
        hint: 'Each call allocates a stack frame until limit expires.',
        explanation: 'Unbounded recursive calls exhaust the call stack memory.',
      },
      {
        id: 'dsa-rec-2',
        difficultyLabel: 'Medium',
        prompt: 'Memoizing naive Fibonacci turns its time complexity from O(2^n) into:',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
        correctIndex: 2,
        hint: 'Each state 0..n is evaluated only once.',
        explanation: 'With n + 1 distinct subproblems computed once each, memoized Fibonacci runs in O(n).',
      },
      {
        id: 'dsa-rec-3',
        difficultyLabel: 'Hard',
        prompt: 'The call stack space used by balanced Binary Tree DFS of n nodes is:',
        options: ['O(1)', 'O(log n)', 'O(n²)', 'O(2^n)'],
        correctIndex: 1,
        hint: 'Maximum active frames equals tree height.',
        explanation: 'At most O(h) frames exist simultaneously; for balanced trees h = O(log n).',
      },
    ],
  },
  {
    id: 'dsa-algorithms',
    order: 11,
    title: 'Algorithms',
    difficulty: 'Advanced',
    timeComplexity: 'Greedy / DP / Divide & Conquer',
    spaceComplexity: 'O(1) optimized Kadane · Varies in DP',
    summary: 'Design paradigms: Greedy choice, Divide & Conquer, and Dynamic Programming.',
    prerequisites: ['Arrays', 'Recursion', 'Complexity Analysis'],
    learningObjectives: [
      'Distinguish when Greedy suffices vs when Dynamic Programming is required',
      'Trace Kadane’s O(n) state transition maxEndingHere = max(x, maxEndingHere + x)',
    ],
    keyTerms: [
      { term: 'Greedy Choice', meaning: 'Making the locally best pick at each step hoping for global optimum.' },
      { term: 'Optimal Substructure', meaning: 'Global solution built cleanly from optimal smaller subsolutions.' },
    ],
    explanation: [
      'Greedy algorithms make the locally optimal choice at each step (e.g., Activity Selection).',
      'Dynamic Programming stores subproblem answers bottom-up or top-down when greedy fails.',
    ],
    realWorldApps: ['Navigation route optimization', 'Resource scheduling', 'Data compression (Huffman)', 'Financial time-series analysis'],
    advantages: ['Solves exponential search problems in polynomial time'],
    disadvantages: ['Greedy can fail subtly without a mathematical exchange proof'],
    commonMistakes: [
      'Initializing Kadane’s best = 0 on arrays where every number is negative (must initialize to nums[0]!)',
      'Assuming greedy works on coin change for arbitrary coin denominations',
    ],
    codeSnippet: `function maxSubarraySum(nums: number[]): number {
  let best = nums[0], current = nums[0];
  for (let i = 1; i < nums.length; i++) {
    current = Math.max(nums[i], current + nums[i]);
    best = Math.max(best, current);
  }
  return best;
}`,
    pythonSnippet: `def max_subarray_sum(nums):
    best = current = nums[0]
    for x in nums[1:]:
        current = max(x, current + x)
        best = max(best, current)
    return best`,
    visualizerType: 'algorithms',
    exercises: [
      {
        id: 'dsa-alg-1',
        difficultyLabel: 'Easy',
        prompt: "Kadane's Algorithm solves Maximum Subarray Sum in what time complexity?",
        options: ['O(n²)', 'O(n log n)', 'O(n)', 'O(1)'],
        correctIndex: 2,
        hint: 'Each element is visited once from left to right.',
        explanation: 'Kadane’s Algorithm scans the array in a single linear pass: O(n).',
      },
      {
        id: 'dsa-alg-2',
        difficultyLabel: 'Medium',
        prompt: 'What must be true for Dynamic Programming to improve over brute-force recursion?',
        options: ['Sorted input', 'Overlapping subproblems & optimal substructure', 'Only 2 loops allowed', 'Adjacency matrix input'],
        correctIndex: 1,
        hint: 'Caching only helps when identical subproblems recur.',
        explanation: 'DP avoids redundant recomputation across overlapping subproblems.',
      },
      {
        id: 'dsa-alg-3',
        difficultyLabel: 'Hard',
        prompt: 'Why should Kadane’s best initialize to nums[0] rather than 0 when non-empty subarrays are required?',
        options: ['Saves one iteration', 'Handles all-negative arrays like [-5, -2, -9] accurately (returns -2)', 'Prevents division by zero', 'Works on strings'],
        correctIndex: 1,
        hint: 'If every item is negative, initializing best = 0 wrongly returns 0.',
        explanation: 'Initializing to nums[0] ensures the true least-negative subarray (-2) is preserved.',
      },
    ],
  },
];
