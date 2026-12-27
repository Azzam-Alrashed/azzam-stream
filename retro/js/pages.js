// The dev's study notes, pages 10 to 111 of the book on the desk. They follow the order of Warford's chapters, but every
// word is ours. One line is one page: title | kind | what is on it, parted by ¦ | a note in blue | a note in red
// Kinds: list, stack (boxes on boxes), flow (boxes and arrows), code, table (cells parted by commas), bits, tree, gate.
const TEXT = `
# 1  COMPUTER SYSTEMS
A company is a tree | tree | President ¦ Sales, Money, Factory ¦ people who do the work | I am down here | orders go down
A machine hides parts | list | Driver sees a wheel ¦ Mechanic sees an engine ¦ Engineer sees metal ¦ Same car, three views | my car: only noises | user = driver!
Three boxes of hardware | flow | CPU: does the work ¦ Main memory: right now ¦ Disk: for later | RAM forgets everything | power off = gone!
What an OS does | list | Manages files ¦ Manages memory ¦ Manages the processor ¦ Starts your programs | the boss nobody sees | level 4
Input, process, output | flow | Input ¦ Processing ¦ Output | coffee > me > code | every program ever
Counting space | table | 1 bit, 0 or 1 ¦ 1 byte, 8 bits ¦ 1 KB, 1000 bytes ¦ 1 KiB, 1024 bytes ¦ 1 MB, 1000 KB | why 1024? because 2^10 | don't mix them!
How long to send it? | code | time = size / speed ¦  ¦ size  = 40 Mb ¦ speed = 8 Mb/s ¦ time  = 5 s | big B = byte, small b = bit | EXAM!
Tables of data | table | id, name, city ¦ 1, Sara, Jeddah ¦ 2, Omar, Riyadh ¦ 3, Lina, Abha | row = one thing | ask WHAT, not HOW
# 2  THE C LANGUAGE
From C to running | flow | You write C ¦ Compiler ¦ Machine code ¦ It runs | or it doesn't :( | read the FIRST error
What a variable has | list | A name ¦ A type ¦ A value ¦ And an address! | like a labeled box | address = where it lives
Where things live | stack | Stack: locals ¦ Heap: malloc ¦ Fixed: globals ¦ Your program | grows and shrinks all day | C memory model
If / else | code | if (age >= 18) { ¦   open(); ¦ } else { ¦   wait(); ¦ } | two roads, pick one | == is not = !!!
Loops | table | while, test first ¦ do, test last ¦ for, count | do runs at least once | off by one... again
Arrays | bits | 7 ¦ 3 ¦ 9 ¦ 4 ¦ 1 | first one is number 0 | a[5] = trouble
Functions | code | int twice(int n) { ¦   return n * 2; ¦ } ¦  ¦ x = twice(21); | n is only a copy | x is 42 :)
By value or by address | table | by value, gets a copy ¦ by address, gets the real one | send where it lives | swap() needs addresses
Recursion | code | int fact(int n) { ¦   if (n <= 1) ¦     return 1; ¦   return n * fact(n-1); ¦ } | to get it, first get it | no base case = crash
Pointers | flow | p holds an address ¦ go to that address ¦ *p is what is there | took me 3 weeks | free() what you malloc()
# 3  INFORMATION REPRESENTATION
Binary counts by twos | bits | 128 ¦ 64 ¦ 32 ¦ 16 ¦ 8 ¦ 4 ¦ 2 ¦ 1 | each place is double | learn these by heart
Reading binary | code |   1  0  1  1 ¦   8  4  2  1 ¦  ¦ 8 + 2 + 1 = 11 | only add where there is a 1 | easy points!
Going to binary | code | 13 / 2 = 6  left 1 ¦  6 / 2 = 3  left 0 ¦  3 / 2 = 1  left 1 ¦  1 / 2 = 0  left 1 ¦  ¦ read up: 1101 | keep the leftovers | bottom to TOP
How far can it count? | table | 4 bits, 0 to 15 ¦ 8 bits, 0 to 255 ¦ 16 bits, 0 to 65535 ¦ n bits, 0 to 2^n - 1 | then back to zero | carry = it did not fit
Negative numbers | flow | Take 5: 0101 ¦ Flip it: 1010 ¦ Add one: 1011 = -5 | two's complement | flip, then +1
The number line | table | 0111, 7 ¦ 0001, 1 ¦ 0000, 0 ¦ 1111, -1 ¦ 1000, -8 | it is really a circle | first bit 1 = negative
Overflow | code |   0111    7 ¦ + 0001    1 ¦ ------- ¦   1000   -8 ?! | rich to broke in 1 step | V bit says: wrong sign
Four little flags | table | N, negative ¦ Z, zero ¦ V, overflow ¦ C, carry | the CPU's sticky notes | branches read these
Hexadecimal | table | 1010, A ¦ 1011, B ¦ 1100, C ¦ 1101, D ¦ 1110, E ¦ 1111, F | 4 bits = 1 letter | CAFE is a number!
Letters are numbers | table | A, 65, 41 hex ¦ a, 97, 61 hex ¦ 0, 48, 30 hex ¦ space, 32, 20 hex | Arabic lives in Unicode | '7' is not 7 !
Floating point | bits | sign ¦ exponent ¦ fraction | like 6.02 x 10^23 | 0.1 + 0.2 is not 0.3
# 4  COMPUTER ARCHITECTURE
Meet Pep/9 | list | A small teaching computer ¦ 16-bit words ¦ 64 KB of memory ¦ Simple enough to know it all | it is not real, but it is | my new best friend
Inside its CPU | table | A, accumulator ¦ X, index ¦ PC, next instruction ¦ SP, top of the stack ¦ IR, this instruction | only a few boxes! | PC is not my PC
Memory is a street | table | 0000, C1 ¦ 0001, 00 ¦ 0002, 0D ¦ 0003, F1 | one house = one byte | address is not content!
One instruction | bits | what to do ¦ how to find it ¦ where it is | 1 byte or 3 bytes | opcode comes first
Load, change, store | flow | LDWA: get it ¦ ADDA: change it ¦ STWA: put it back | everything goes through A | the whole job, really
Which end first? | table | big endian, 12 34 ¦ little endian, 34 12 | people really fight on this | Pep/9 is big endian
The von Neumann cycle | flow | Fetch ¦ Decode ¦ Move PC on ¦ Execute | repeat forever, no holidays | THE most important loop
Programs are data | list | Code sits in memory ¦ Data sits in memory too ¦ They look just the same ¦ So code can change code | spooky | a bug can run your data!
# 5  ASSEMBLY LANGUAGE
Names, not numbers | table | C1, LDWA ¦ E1, STWA ¦ 61, ADDA ¦ 00, STOP | thank you, assembler | one line = one instruction
Dot commands | table | .ASCII, text ¦ .BLOCK, empty bytes ¦ .WORD, a number ¦ .END, that is all | not for the CPU | only the assembler reads these
What an assembler does | flow | Your words ¦ Look up each one ¦ Bits | a dictionary that works hard | it does NOT think for you
Hello! | code | STRO msg,d ¦ STOP ¦ msg: .ASCII "Hi\\x00" ¦ .END | \\x00 = the end | my first one worked!!
Immediate or direct | table | 5 with i, the number 5 ¦ 5 with d, what is at 5 | one letter, big bug | lost 2 hours here
Reading numbers | code | DECI num,d ¦ LDWA num,d ¦ ADDA 1,i ¦ STWA num,d ¦ DECO num,d | in, change, out | DECI is really a trap
Symbols | code | BR main ¦ num: .BLOCK 2 ¦ main: DECI num,d ¦ STOP | names for addresses | jump OVER the data
Shifting | code | 0000 0101 =  5 ¦ shift left ¦ 0000 1010 = 10 ¦ shift left ¦ 0001 0100 = 20 | left = times 2 | cheap math!
# 6  COMPILING TO ASSEMBLY
The stack | stack | newest ¦ newer ¦ old ¦ oldest | like plates | last in, first out
Locals live on it | code | SUBSP 2,i  ;make room ¦ LDWA 5,i ¦ STWA 0,s ¦ ADDSP 2,i  ;clean up | s = count from the top | give back what you take
An if, underneath | flow | Compare ¦ Test the flags ¦ Jump over, or not | there is no if down here | the test is turned around
A loop, underneath | code | loop: LDWA n,d ¦   BREQ done ¦   SUBA 1,i ¦   STWA n,d ¦   BR loop ¦ done: STOP | a loop is a jump back | forget BR = no loop
Spaghetti code | list | Jumps to everywhere ¦ Nobody can follow it ¦ Three shapes are enough: ¦ In order, choose, repeat | looks like my first project | goto = trouble
Calling a function | flow | Push the parameters ¦ CALL: save where I was ¦ Do the work ¦ RET: go back there | leave a bookmark first | return address = on the stack
A stack frame | stack | locals ¦ return address ¦ parameters ¦ return value | one for every call | draw it. always draw it.
Arrays, underneath | code | LDWX i,d ¦ ASLX       ;times 2 ¦ LDWA list,x | X says how far to walk | a word is 2 bytes!
Linked lists | flow | 10, next ¦ 20, next ¦ 30, end | a treasure hunt | lose the first = lose all
# 7  LANGUAGE TRANSLATION
What is a grammar? | list | Words you may use ¦ Rules to swap them ¦ A place to start ¦ Out comes a language | Arabic has one, C has one | Yasin has BOTH
A tiny grammar | code | number > digit ¦ number > digit number ¦ digit  > 0 | 1 | ... | 9 | it uses itself! | recursion again
Parsing | tree | sentence ¦ verb, object ¦ is it allowed? | find the tree | no tree = syntax error
State machines | flow | Start ¦ Saw a letter ¦ Letters and digits ¦ Done: it is a name | bubbles and arrows | I drew 11 of these
Inside a compiler | flow | Letters ¦ Words ¦ Tree ¦ Code | Yasin does this too | lexer, parser, generator
Two ways to code it | table | table, look it up ¦ direct, a big switch | table: easy to change | switch: easy to read
Bad input | list | People type anything ¦ Say what is wrong ¦ Say where it is ¦ Never just crash | users are creative | good errors = kind
# 8  PROCESS MANAGEMENT
The loader | flow | Program on disk ¦ Copied to memory ¦ PC set to its start | who loads the loader? | mind = blown
Traps | flow | Your program asks ¦ The OS steps in ¦ Does it for you ¦ And gives control back | like calling a waiter | saves ALL registers
Interrupts | list | A key is pressed ¦ The CPU stops its work ¦ Handles the key ¦ Goes on as before | my phone does this to me | nobody asked it to come
What is a process? | list | A program that is running ¦ With its own registers ¦ Its own memory ¦ And its own turn | program = recipe | process = cooking
Taking turns | table | time 1, music ¦ time 2, chat ¦ time 3, music ¦ time 4, game | so fast it looks like one | only ONE at a time per core
Two at the same time | code | A reads 5 ¦ B reads 5 ¦ A writes 6 ¦ B writes 6 ¦ we wanted 7 | one ride got lost | race condition!!
Critical sections | list | One in, others wait ¦ Do not wait forever ¦ Do not stay long | one bathroom, 2 brothers | lock the door
Semaphores | table | wait, take one ¦ signal, give it back ¦ zero, sleep | like parking places | forget signal = stuck
Deadlock | flow | A has the pen ¦ B has the paper ¦ Each waits for the other | both are very polite | fix: same order for all
# 9  STORAGE MANAGEMENT
Sharing memory | stack | Operating system ¦ Game ¦ Browser ¦ free | browser wants it all | who gets how much?
Fake addresses | flow | Program says: 100 ¦ Add the base: 5000 ¦ Really it is 5100 | everyone thinks they are at 0 | logical > physical
Little holes | stack | used ¦ hole ¦ used ¦ hole ¦ used | enough space, but in bits | fragmentation
Paging | table | page 0, frame 5 ¦ page 1, frame 2 ¦ page 2, frame 9 | cut it all in equal parts | the table finds them
Virtual memory | list | Load only what you need ¦ Keep the rest on disk ¦ Not here? Page fault! ¦ Bring it, then go on | bigger than it really is | disk is SO slow
Who has to leave? | table | FIFO, the oldest ¦ LRU, not used for long | my closet uses neither | LRU usually wins
How a disk is timed | list | Seek: move the arm ¦ Latency: wait for the turn ¦ Transfer: read it | SSD: no arm at all | seek is the slow one
Where files go | table | contiguous, side by side ¦ linked, a chain ¦ indexed, a list of blocks | index = fast jumps | file = a nice lie
Finding mistakes | bits | 1 ¦ 0 ¦ 1 ¦ 1 ¦ 1 | last one makes it even | parity finds 1, fixes 0
RAID | table | 0, fast and brave ¦ 1, two copies ¦ 5, parity all around | 0 = zero safety | RAID is not a backup!
# 10  COMBINATIONAL CIRCUITS
AND | gate | AND ¦ 0 0 0 ¦ 0 1 0 ¦ 1 0 0 ¦ 1 1 1 | both, or nothing | one 0 and it is 0
OR | gate | OR ¦ 0 0 0 ¦ 0 1 1 ¦ 1 0 1 ¦ 1 1 1 | one is enough | 1 + 1 = 1 here!
NAND | gate | NAND ¦ 0 0 1 ¦ 0 1 1 ¦ 1 0 1 ¦ 1 1 0 | AND, upside down | can build EVERYTHING
XOR | gate | XOR ¦ 0 0 0 ¦ 0 1 1 ¦ 1 0 1 ¦ 1 1 0 | different? then 1 | it adds two bits!
Boolean rules | code | x + 0 = x ¦ x * 1 = x ¦ x + x' = 1 ¦ x * x' = 0 ¦ (xy)' = x' + y' | swap + and *, 0 and 1 | De Morgan!!
Karnaugh maps | table | ., 00, 01, 11, 10 ¦ 0, 0, 1, 1, 0 ¦ 1, 0, 1, 1, 0 | circle the ones together | 00 01 11 10 !!
Choosing and finding | table | multiplexer, many to one ¦ decoder, number to line ¦ demultiplexer, one to many | mux = a TV remote | they are everywhere
Adding with gates | code | sum   = a XOR b XOR c ¦ carry = two or more 1s ¦  ¦ a chain of 16 of them ¦ adds 16-bit numbers | the carry walks along | subtract = flip, then add
# 11  SEQUENTIAL CIRCUITS
Circuits remember | list | Send the output back in ¦ Now it holds one bit ¦ Set makes it 1 ¦ Reset makes it 0 | two gates, one memory! | never S and R together
The clock | bits | 0 ¦ 1 ¦ 0 ¦ 1 ¦ 0 ¦ 1 ¦ 0 ¦ 1 | tick tock | GHz = billions a second
Flip-flops | table | SR, set or reset ¦ JK, SR but safe ¦ D, remembers D ¦ T, flips over | D is the popular one | changes on the clock
Registers | bits | D ¦ D ¦ D ¦ D ¦ D ¦ D ¦ D ¦ D | 8 flip-flops = 1 byte | one clock for all
Buses | flow | CPU ¦ The bus: shared wires ¦ Memory, disk, screen | it really is a bus | ONE talks at a time
Memory chips | table | address, which one ¦ data, what is in it ¦ control, read or write | same 3 things, always | 10 lines > 1024 places
# 12  COMPUTER ORGANIZATION
One step at a time | flow | Registers put out values ¦ The ALU works ¦ The result goes back | one clock, one step | this is microcode
Fetch, for real | list | Send PC to memory ¦ Wait for the byte ¦ Put it in IR ¦ Add one to PC | all this for ONE byte | so memory is slow...
Cache | stack | Registers: fastest ¦ Cache ¦ Main memory ¦ Disk: slowest | snacks near the desk | used it? will use it again
What makes it fast? | code | time = instructions ¦      x cycles for each ¦      x time of a cycle | three ways to win | EXAM! surely!
RISC or CISC | table | RISC, few and simple ¦ CISC, many and rich | my M5 is RISC | simple can be faster
Pipelining | table | wash, 1, 2, 3 ¦ dry, ., 1, 2 ¦ fold, ., ., 1 | laundry! do not wait | a branch spoils it
MIPS | list | 32 registers ¦ Every instruction 32 bits ¦ Only two touch memory: ¦ Load and store | so clean | everything the same size
The big picture | stack | Application ¦ Language ¦ Assembly ¦ OS ¦ Machine ¦ Microcode ¦ Gates | I know what is under it all! | WE FINISHED!!!
`;

// Turns such a text into pages. hacking-pages.js is written the same way.
export function read(text) {
  let chapter = '';
  return text.trim().split('\n').flatMap(line => {
    if (line.startsWith('# ')) { chapter = 'CHAPTER ' + line.slice(2); return []; }
    // the parts are taken from both ends, because code may hold a | of its own
    const parts = line.split(' | '), [title, kind] = parts, [blue, red] = parts.slice(-2);
    return [{ chapter, title, kind, on: parts.slice(2, -2).join(' | ').split(' ¦ ').map(s => s.replace(/^¦ | ¦$/g, '')), blue, red }];
  });
}
export const PAGES = read(TEXT);
