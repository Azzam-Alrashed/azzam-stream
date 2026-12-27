// The dev's study notes, pages 10 to 69 of the Hacking book. They follow the order of Erickson's chapters, but every word is ours.
// How a line is written is explained in pages.js. Attacks are ideas only here: no exploit that works, no shellcode, no attack
// commands; and every attack has its fix, on the same page or in chapter 6 or 7.
// Not in the book's contents, added by us: bug reports, the Morris worm, DNS, canaries, safe languages, updates, WPA and passkeys.
import { read } from './pages.js';
export const PAGES = read(`
# 1  INTRODUCTION
What is a hacker? | list | Curious how things work ¦ Finds a use nobody planned ¦ Loves a clever solution ¦ Does not need a hoodie | so... me? | not the same as a thief
Clever or criminal? | table | your own PC, fun ¦ with permission, a job ¦ without it, a crime | same skills, all three | permission is the difference
Ask permission first | list | Who owns it? ¦ What may I test? ¦ From when to when? ¦ Get it in writing | "he said ok" is not enough | no paper = no hacking
Think like an attacker | flow | What did they expect? ¦ What if I do not do that? ¦ What happens now? | age: minus 5 | users do this by accident
Three things to protect | table | secret, only you can read it ¦ correct, nobody changed it ¦ there, it works when needed | in books: C, I, A | not the spies!
# 2  PROGRAMMING
From C to the machine | flow | You write C ¦ Compiler ¦ Machine code ¦ The CPU just obeys | seen this in Warford! | it never asks WHY
Little boxes in the CPU | table | EAX, results ¦ ESP, top of the stack ¦ EBP, this function's frame ¦ EIP, next instruction | old 32-bit names | who owns EIP owns the program
A map of memory | stack | Stack: grows down ¦ free space ¦ Heap: grows up ¦ Globals ¦ Code: read only | high addresses on top | they grow at each other!
The stack | stack | newest ¦ newer ¦ old ¦ oldest | plates again | last in, first out
Calling a function | flow | Put the arguments ready ¦ Save where to come back ¦ Make room for locals ¦ Work, then go back | a bookmark on the stack | remember this one!!
The return address | stack | locals ¦ saved frame pointer ¦ return address ¦ arguments | low addresses on top now! | it sits NEXT TO your data
Pointers | code | int age = 20; ¦ int *p = &age; ¦  ¦ *p = 21; ¦ // age is 21 now | p knows where age lives | wrong address = wrong victim
Text ends with a zero | bits | S ¦ a ¦ r ¦ a ¦ zero | 4 letters need 5 boxes | forget the 0 = reads on and on
Who may touch a file? | table | ., read, write, run ¦ owner, yes, yes, yes ¦ group, yes, no, yes ¦ others, no, no, no | rwx r-x --- | 777 is not a fix!!
Root | list | The user who may do all ¦ Some programs run as root ¦ Break one of those ¦ and you are root too | so give less power | least privilege = the fix
# 3  EXPLOITATION
What is a bug? | flow | What I meant ¦ What I wrote ¦ What it does | the PC does what I WROTE | not what I meant :(
What is an exploit? | flow | A bug ¦ Input made on purpose ¦ The program works for them | a bug with a plan | no bug = no exploit
Off by one | code | int a[5]; ¦ for (i = 0; i <= 5; i++) ¦   a[i] = 0; ¦  ¦ // fix: i < 5 | 5 boxes, 6 steps | fence posts!!
A buffer too small | bits | A ¦ Z ¦ Z ¦ A ¦ M ¦ ! | 5 boxes, 6 letters | who owns box 6?
What gets written over? | stack | the buffer, full ¦ other locals ¦ saved frame pointer ¦ return address | low on top: it runs down the page | C does not check. YOU do.
First, it crashes | flow | Return address is now junk ¦ CPU jumps to nowhere ¦ Segmentation fault | the lucky case, really | a crash is a warning!
Then, it obeys | flow | Return address is chosen ¦ CPU jumps there ¦ Somebody else drives | same bug, worse person | fixes: chapter 6
The heap overflows too | stack | my buffer, too full ¦ the next block ¦ and the next | no return address here | but still your data!
Function pointers | flow | A box holds an address ¦ The program calls it ¦ Change the box, change the call | a phone book you can edit | check sizes BEFORE copying
Format strings | code | printf(name);        // bad ¦  ¦ printf("%s", name);  // good | the user writes the format?! | 5 more letters fix it
The safe version | code | char name[16]; ¦ snprintf(name, ¦          sizeof name, ¦          "%s", input); | too long? it gets cut | always say HOW BIG
The Morris worm, 1988 | list | A student's experiment ¦ Used an overflow, and more ¦ Copied itself far too often ¦ Thousands of machines stuck | the internet was tiny then | he was convicted for it
Found a bug? | flow | Tell the owner, quietly ¦ Give them time to fix it ¦ Then tell the world | some companies pay! | do not test on real users
# 4  NETWORKING
Layers | stack | Application: the web ¦ Transport: TCP ¦ Network: IP ¦ Link: Wi-Fi or cable | a letter in a letter in... | the book has 7, OSI
An IP address | bits | 192 ¦ 168 ¦ 1 ¦ 20 | 4 numbers, 0 to 255 | 192.168 = private, not online
Ports | table | 22, SSH ¦ 53, DNS ¦ 80, web ¦ 443, web with a lock | one house, many doors | close what you don't use
A packet | stack | from, to ¦ which port ¦ which number am I ¦ a piece of your data | a cat video = thousands | "from" can be a lie!
The handshake | flow | SYN: can we talk? ¦ SYN-ACK: yes, can you? ¦ ACK: yes, go! | TCP is so polite | 3 steps, every time
Sockets | code | socket();  // get a phone ¦ bind();    // get a number ¦ listen();  // switch it on ¦ accept();  // pick up | this is a server | everything they send = input
DNS | flow | You type a name ¦ DNS looks it up ¦ You get an address | the internet's contacts | a lie? HTTPS warns you
Sniffing | list | Packets pass by others ¦ Anyone near can read them ¦ unless they are locked ¦ So: use HTTPS | like a postcard | cafe Wi-Fi...
ARP: who has this IP? | flow | "Who is the router?" ¦ A liar says: "Me!" ¦ Your packets go to him | it believes anybody | fix: HTTPS, guarded switches
Too many guests | flow | Thousands ask at once ¦ The server is full ¦ Real people wait outside | denial of service | fix: limits, filters, big CDN
Knocking on doors | table | open, somebody answers ¦ closed, go away ¦ filtered, silence | a port scan | only on YOUR machines!
# 5  SHELLCODE
What is shellcode? | flow | A few tiny instructions ¦ Sent in as data ¦ The CPU runs them as code | code and data look the same | Warford said so!!
Asking the system | flow | Put a number in a register ¦ Call the kernel ¦ It does the work | open, read, write, run... | every program does this
Why "shell"? | list | A shell takes commands ¦ Early ones opened a shell ¦ So the name stayed ¦ even if it does other things | like "dialing" a phone | shell as root = game over
Zeros are a problem | bits | A ¦ B ¦ zero ¦ C ¦ D | text copy stops at 0 | so it must have no zeros
How do we catch it? | list | Data that looks like code ¦ A web server opens a shell? ¦ Strange calls to the system ¦ Best: data may never run | alarm bells | next chapter: the FIXES
# 6  COUNTERMEASURES
Logs | code | 03:12 login failed ¦ 03:12 login failed ¦ 03:12 login failed ¦ 03:13 login ok ?! | the diary of a server | keep a copy somewhere ELSE
Somebody is watching | table | known attack, looks familiar ¦ strange, not like yesterday | intrusion detection | too many alarms = ignored
The canary | stack | the buffer ¦ CANARY: secret number ¦ return address | changed? stop at once! | from the coal mines, poor bird
Data may not run | table | ., write, run ¦ stack, yes, no ¦ heap, yes, no ¦ code, no, yes | write OR run, never both | NX bit
Move the furniture | table | ., today, tomorrow ¦ stack, 7ffd, 7ffc ¦ heap, 55a0, 5614 ¦ library, 7f3c, 7f90 | ASLR: new places each run | one leaked address spoils it
Languages that check | code | let a = [1, 2, 3]; ¦ let i = read_number(); ¦  ¦ a[i]  // i = 9? it stops | Rust, Swift, Java, Python | stops, not "reads anyway"
Update! | flow | A fix comes out ¦ Attackers read it too ¦ They hunt who is late | "remind me tomorrow" x 40 | update TODAY
Many walls | stack | Good code ¦ Canary, NX, ASLR ¦ Least privilege ¦ Logs ¦ Backups | every wall has a hole | not all in the same place!
# 7  CRYPTOLOGY
One key for both | flow | Hello ¦ lock with the key ¦ x8#kQ ¦ same key opens it | fast: AES | how do I send you the key??
Two keys | table | public key, give to all ¦ private key, never share | open padlocks for everyone | public locks, private opens
Hashing | code | cat  -> 77af778b... ¦ cats -> all different ¦  ¦ and never back again | a fingerprint of data | hash is NOT encryption
Salt your passwords | table | ., password, salt, hash ¦ Sara, 1234, k9, e71c ¦ Omar, 1234, x2, 08ba | same password, other hash | use Argon2 or bcrypt
Guessing passwords | table | 1234, at once ¦ a word, seconds ¦ word + 1!, minutes ¦ 5 random words, ages | length wins | same one everywhere = NO
The man in the middle | flow | You ¦ Somebody in between ¦ Your bank | he reads, and passes it on | that warning page? BELIEVE it
Wi-Fi locks | table | WEP, broken ¦ WPA, old ¦ WPA2, ok ¦ WPA3, best | check your router tonight! | WEP opens in minutes
Passkeys | list | No password to steal ¦ The key stays with you ¦ A fake site gets nothing ¦ Your finger says yes | two keys, from page 63! | WE FINISHED!!! stay legal
`);
