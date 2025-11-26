
import { Difficulty, Scenario, NodeType, FlowNode, FlowEdge } from './types';

// Helper to check connections loosely based on text content
const hasConnection = (
  nodes: FlowNode[], 
  edges: FlowEdge[], 
  fromText: string, 
  toText: string, 
  edgeLabel?: string
): boolean => {
  const sources = nodes.filter(n => n.text.toLowerCase().includes(fromText.toLowerCase()));
  const targets = nodes.filter(n => n.text.toLowerCase().includes(toText.toLowerCase()));

  return sources.some(source => 
    targets.some(target => 
      edges.some(e => {
        const matchesNodes = e.sourceId === source.id && e.targetId === target.id;
        if (!matchesNodes) return false;
        if (edgeLabel) {
          return e.label?.toLowerCase() === edgeLabel.toLowerCase();
        }
        return true;
      })
    )
  );
};

export const SCENARIOS: Scenario[] = [
  // --- EASY SCENARIOS ---
  {
    id: 'easy-1',
    title: 'Newsletter Signup',
    description: 'A user wants to subscribe to a newsletter. They need to enter their email address. The system should then validate the email. If valid, show a success message; otherwise, show an error.',
    steps: 'Start -> Enter Email -> Validate? -> Success or Error',
    difficulty: Difficulty.EASY,
    maxScore: 100,
    validationRules: [
      { description: 'Includes a Start node', check: (nodes) => nodes.some(n => n.type === NodeType.START) },
      { description: 'Action for entering email', check: (nodes) => nodes.some(n => n.type === NodeType.ACTION && n.text.toLowerCase().includes('email')) },
      { description: 'Decision for validation', check: (nodes) => nodes.some(n => n.type === NodeType.DECISION) },
      { description: 'Connects Start to Email', check: (nodes, edges) => hasConnection(nodes, edges, 'start', 'email') },
      { description: 'Connects Email to Validation', check: (nodes, edges) => hasConnection(nodes, edges, 'email', 'valid') }
    ]
  },
  {
    id: 'easy-2',
    title: 'User Login',
    description: 'A user attempts to log in to the application. They must input their credentials. The system checks if these are valid. If yes, they go to the Dashboard; if no, they see an Error Message.',
    steps: 'Start -> Input Credentials -> Valid? -> Dashboard or Error Message',
    difficulty: Difficulty.EASY,
    maxScore: 100,
    validationRules: [
      { description: 'Start node', check: (nodes) => nodes.some(n => n.type === NodeType.START) },
      { description: 'Credentials Input Action', check: (nodes) => nodes.some(n => n.type === NodeType.ACTION && (n.text.toLowerCase().includes('input') || n.text.toLowerCase().includes('cred'))) },
      { description: 'Validation Decision', check: (nodes) => nodes.some(n => n.type === NodeType.DECISION) },
      { description: 'Success Path', check: (nodes, edges) => hasConnection(nodes, edges, 'valid', 'dash', 'yes') || hasConnection(nodes, edges, 'valid', 'success', 'yes') }
    ]
  },
  {
    id: 'easy-3',
    title: 'Logout Process',
    description: 'A user clicks the logout button. The system asks for confirmation ("Are you sure?"). If the user confirms (Yes), they are redirected to the Home page. If they cancel (No), they stay on the current page.',
    steps: 'User clicks logout -> System asks "Are you sure?" -> Yes: Redirect Home / No: Stay on Page',
    difficulty: Difficulty.EASY,
    maxScore: 100,
    validationRules: [
      { description: 'Start Action (Click Logout)', check: (nodes) => nodes.some(n => n.type === NodeType.START || n.text.toLowerCase().includes('log')) },
      { description: 'Confirmation Decision', check: (nodes) => nodes.some(n => n.type === NodeType.DECISION && n.text.toLowerCase().includes('sure')) },
      { description: 'Redirect Home Action', check: (nodes) => nodes.some(n => n.type === NodeType.ACTION && n.text.toLowerCase().includes('home')) },
      { description: 'Stay/Cancel Action', check: (nodes) => nodes.some(n => n.type === NodeType.ACTION && (n.text.toLowerCase().includes('stay') || n.text.toLowerCase().includes('cancel'))) }
    ]
  },
  {
    id: 'easy-4',
    title: 'Add to Favorites',
    description: 'A user finds an item they like and clicks the heart icon. The system adds the item to their favorites list and then updates the icon state to show it is selected.',
    steps: 'User clicks heart icon -> Item added to list -> Update Icon State -> End',
    difficulty: Difficulty.EASY,
    maxScore: 100,
    validationRules: [
      { description: 'Start', check: (nodes) => nodes.some(n => n.type === NodeType.START) },
      { description: 'Add to List Action', check: (nodes) => nodes.some(n => n.type === NodeType.ACTION && n.text.toLowerCase().includes('add')) },
      { description: 'Update Icon Action', check: (nodes) => nodes.some(n => n.type === NodeType.ACTION && n.text.toLowerCase().includes('icon')) },
      { description: 'Sequential Flow', check: (nodes, edges) => hasConnection(nodes, edges, 'add', 'icon') }
    ]
  },
  {
    id: 'easy-5',
    title: 'Simple Search',
    description: 'A user wants to find something. They type a query into the box and click Search. The system then displays the matching results.',
    steps: 'Start -> Type Query -> Click Search -> Display Results -> End',
    difficulty: Difficulty.EASY,
    maxScore: 100,
    validationRules: [
      { description: 'Type Query Action', check: (nodes) => nodes.some(n => n.type === NodeType.ACTION && n.text.toLowerCase().includes('type')) },
      { description: 'Display Results Action', check: (nodes) => nodes.some(n => n.type === NodeType.ACTION && n.text.toLowerCase().includes('result')) },
      { description: 'Direct Connection', check: (nodes, edges) => hasConnection(nodes, edges, 'type', 'search') || hasConnection(nodes, edges, 'search', 'result') }
    ]
  },

  // --- MEDIUM SCENARIOS ---
  {
    id: 'medium-1',
    title: 'Password Reset',
    description: 'A user has forgotten their password. They request a reset via email. First, check if the email exists. If it does, send a code. The user enters the code. Check if the code is valid. If yes, allow them to reset the password.',
    steps: 'Request Email -> Exists? -> Send Code -> Enter Code -> Valid? -> Reset Password',
    difficulty: Difficulty.MEDIUM,
    maxScore: 100,
    validationRules: [
      { description: 'Checks if Email Exists', check: (nodes) => nodes.some(n => n.type === NodeType.DECISION && n.text.toLowerCase().includes('exist')) },
      { description: 'Send Code Action', check: (nodes) => nodes.some(n => n.type === NodeType.ACTION && n.text.toLowerCase().includes('send')) },
      { description: 'Check Code Validity', check: (nodes) => nodes.some(n => n.type === NodeType.DECISION && (n.text.toLowerCase().includes('valid') || n.text.toLowerCase().includes('code'))) },
      { description: 'Reset Password Action', check: (nodes) => nodes.some(n => n.type === NodeType.ACTION && n.text.toLowerCase().includes('reset')) }
    ]
  },
  {
    id: 'medium-2',
    title: 'Basic Item Purchase',
    description: 'A user views their cart and proceeds to checkout. They enter payment details. The system checks if the details are valid. If not, show an error. If valid, process the payment and show a receipt.',
    steps: 'View Cart -> Checkout -> Payment Details -> Details Valid? -> (No: Error) / (Yes: Process -> Receipt)',
    difficulty: Difficulty.MEDIUM,
    maxScore: 100,
    validationRules: [
      { description: 'Checkout Action', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('check')) },
      { description: 'Payment Validation Decision', check: (nodes) => nodes.some(n => n.type === NodeType.DECISION && n.text.toLowerCase().includes('valid')) },
      { description: 'Error Path', check: (nodes, edges) => hasConnection(nodes, edges, 'valid', 'error', 'no') },
      { description: 'Success Path', check: (nodes, edges) => hasConnection(nodes, edges, 'process', 'receipt') }
    ]
  },
  {
    id: 'medium-3',
    title: 'Profile Update',
    description: 'A user edits their profile info and clicks Save. The system checks if data actually changed. If no changes, do nothing. If yes, validate the new data. If valid, save to the database.',
    steps: 'Edit Info -> Click Save -> Data Changed? -> (No: No-op) / (Yes: Validate -> Valid? -> Save DB)',
    difficulty: Difficulty.MEDIUM,
    maxScore: 100,
    validationRules: [
      { description: 'Edit Info Action', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('edit')) },
      { description: 'Changed Decision', check: (nodes) => nodes.some(n => n.type === NodeType.DECISION && n.text.toLowerCase().includes('change')) },
      { description: 'Validation Decision', check: (nodes) => nodes.some(n => n.type === NodeType.DECISION && n.text.toLowerCase().includes('valid')) },
      { description: 'Save Action', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('save')) }
    ]
  },
  {
    id: 'medium-4',
    title: 'Friend Request',
    description: 'A user searches for another user and tries to add them. Check if they are already friends. If yes, show an error. If no, send the friend request and notify the user.',
    steps: 'Search User -> Send Request -> Already Friends? -> (Yes: Error) / (No: Request Sent -> Notify)',
    difficulty: Difficulty.MEDIUM,
    maxScore: 100,
    validationRules: [
      { description: 'Search Action', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('search')) },
      { description: 'Already Friends Decision', check: (nodes) => nodes.some(n => n.type === NodeType.DECISION && n.text.toLowerCase().includes('friend')) },
      { description: 'Notify Action', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('notify')) },
      { description: 'Logic Check', check: (nodes, edges) => hasConnection(nodes, edges, 'friend', 'sent', 'no') }
    ]
  },
  {
    id: 'medium-5',
    title: 'Image Upload',
    description: 'A user selects a file to upload. The system must check two things: Is it an image file? And is the size under 5MB? If either check fails, show an error. If both pass, upload the file.',
    steps: 'Select File -> Is Image? -> (No: Error) -> Is Size < 5MB? -> (No: Error) -> Upload -> Success',
    difficulty: Difficulty.MEDIUM,
    maxScore: 100,
    validationRules: [
      { description: 'Two Decisions needed', check: (nodes) => nodes.filter(n => n.type === NodeType.DECISION).length >= 2 },
      { description: 'Type Check', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('image')) },
      { description: 'Size Check', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('size') || n.text.toLowerCase().includes('mb')) },
      { description: 'Upload Action', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('upload')) }
    ]
  },

  // --- HARD SCENARIOS ---
  {
    id: 'hard-1',
    title: 'Checkout with Timer',
    description: 'A high-demand checkout flow. The user enters the cart and a timer starts. They enter payment info. The system checks if the timer has expired. If expired, release the stock. If not, process the payment.',
    steps: 'Cart -> Timer Starts -> Payment Info -> Timer Expired? -> (Yes: Release Stock) / (No: Process -> Success)',
    difficulty: Difficulty.HARD,
    maxScore: 100,
    validationRules: [
        { description: 'Timer Logic', check: (nodes) => nodes.some(n => n.type === NodeType.DECISION && n.text.toLowerCase().includes('time')) },
        { description: 'Stock Release', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('stock')) },
        { description: 'Expired Path', check: (nodes, edges) => hasConnection(nodes, edges, 'time', 'stock', 'yes') },
        { description: 'Success Path', check: (nodes, edges) => hasConnection(nodes, edges, 'time', 'process', 'no') || hasConnection(nodes, edges, 'time', 'pay', 'no') }
    ]
  },
  {
    id: 'hard-2',
    title: 'Loan Application',
    description: 'A user fills out a loan form. Check if Credit Score is > 700. If no, Reject immediately. If yes, check if Income is > 50k. If Income is low, send for Manual Review. If Income is high, Auto-Approve.',
    steps: 'Fill Form -> Credit Score > 700? -> (No: Reject) -> Income > 50k? -> (No: Review) / (Yes: Approve)',
    difficulty: Difficulty.HARD,
    maxScore: 100,
    validationRules: [
      { description: 'Credit Score Decision', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('score') || n.text.toLowerCase().includes('700')) },
      { description: 'Income Decision', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('income') || n.text.toLowerCase().includes('50k')) },
      { description: 'Manual Review Action', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('review')) },
      { description: 'Approval Path', check: (nodes, edges) => hasConnection(nodes, edges, 'income', 'approve', 'yes') }
    ]
  },
  {
    id: 'hard-3',
    title: 'Subscription Upgrade',
    description: 'A user selects a new plan. Check if they have a payment method on file. If not, make them add a card (loop until success). Then, calculate the proration amount, charge the difference, and finally update their access.',
    steps: 'Select Plan -> Has Payment Method? -> (No: Add Card -> Success?) -> Calculate Proration -> Charge Diff -> Update Access',
    difficulty: Difficulty.HARD,
    maxScore: 100,
    validationRules: [
      { description: 'Payment Method Check', check: (nodes) => nodes.some(n => n.type === NodeType.DECISION && n.text.toLowerCase().includes('method')) },
      { description: 'Add Card Loop', check: (nodes, edges) => hasConnection(nodes, edges, 'method', 'card', 'no') },
      { description: 'Calculation Action', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('calc') || n.text.toLowerCase().includes('prorat')) },
      { description: 'Charge Action', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('charge')) }
    ]
  },
  {
    id: 'hard-4',
    title: 'Two-Factor Auth',
    description: 'A login flow with 2FA. User logs in. Password valid? If no, Error. If yes, ask: SMS or App? If SMS, send text. If App, check token. Finally, validate the code entered. If valid, Success.',
    steps: 'Login -> Password OK? -> (No: Error) -> SMS or App? -> (SMS: Send Text) / (App: Check Token) -> Code Valid? -> Success',
    difficulty: Difficulty.HARD,
    maxScore: 100,
    validationRules: [
      { description: 'Password Decision', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('pass')) },
      { description: 'Method Decision', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('sms') || n.text.toLowerCase().includes('app')) },
      { description: 'Code Validation Decision', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('code')) },
      { description: 'Complex Branching', check: (nodes) => nodes.filter(n => n.type === NodeType.DECISION).length >= 3 }
    ]
  },
  {
    id: 'hard-5',
    title: 'Delete Account',
    description: 'User requests account deletion. They must give a reason. Ask if they want to keep their data. If Yes, Archive data then Soft Delete. If No, Hard Delete everything. Finally, send a Goodbye Email.',
    steps: 'Request Delete -> Reason Given -> Keep Data? -> (Yes: Archive -> Soft Delete) / (No: Hard Delete) -> Send Goodbye Email',
    difficulty: Difficulty.HARD,
    maxScore: 100,
    validationRules: [
      { description: 'Keep Data Decision', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('keep') || n.text.toLowerCase().includes('data')) },
      { description: 'Archive Action', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('archive')) },
      { description: 'Hard Delete Action', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('hard')) },
      { description: 'Goodbye Email Action', check: (nodes) => nodes.some(n => n.text.toLowerCase().includes('email')) }
    ]
  }
];

export const TARGET_SCORE = 500;
