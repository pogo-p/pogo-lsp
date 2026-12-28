// SYNTAX TEST "source.p" "machines, events, statements"
event eReq: tReq, eDone;
//<----- storage.type.p
//    ^^^^ entity.name.type.event.p
//          ^^^^ entity.name.type.p
type tReq = (client: machine, ids: seq[int]);
//<---- storage.type.p
//   ^^^^ entity.name.type.p
//                   ^^^^^^^ support.type.p
//                                 ^^^ support.type.p
//                                     ^^^ support.type.p
/* a comment with machine */ enum Color { RED = 1 }
//        ^^^^^^^^^^^^^^^^^^ comment.block.p
//                                ^^^^^ entity.name.type.p
//                                              ^ constant.numeric.p
spec Once observes eReq {
//<---- storage.type.p
//   ^^^^ entity.name.type.p
//        ^^^^^^^^ storage.modifier.p
  start hot state Waiting {
//^^^^^ ^^^ storage.modifier.p
//          ^^^^^ storage.type.p
//                ^^^^^^^ entity.name.type.state.p
    on eReq do (req: tReq) { goto Waiting; }
//  ^^ keyword.control.p
//          ^^ keyword.control.p
//                   ^^^^ entity.name.type.p
//                           ^^^^ keyword.control.p
//                                ^^^^^^^ entity.name.type.state.p
    defer eDone; ignore eDone;
//  ^^^^^ keyword.control.p
//               ^^^^^^ keyword.control.p
  }
}
machine M receives eReq; {
//<------- storage.type.p
//        ^^^^^^^^ storage.modifier.p
  fun twice(x: int): float { return x * 2.5; }
//^^^ storage.type.function.p
//    ^^^^^ entity.name.function.p
//                   ^^^^^ support.type.p
//                           ^^^^^^ keyword.control.p
//                                    ^ keyword.operator.p
//                                      ^^^ constant.numeric.p
  start state S {
    entry {
      send new M(), eReq, (client = this, ids = default(seq[int]));
//    ^^^^ keyword.control.p
//         ^^^ keyword.operator.new.p
//             ^ entity.name.type.p
//                                  ^^^^ variable.language.p
//                                              ^^^^^^^ support.function.p
      print format("{0} \"is\" {1}", twice(1), sizeof(x) >= 3);
//    ^^^^^ keyword.control.p
//          ^^^^^^ support.function.p
//                  ^^^ constant.other.placeholder.p
//                      ^^ constant.character.escape.p
//                                   ^^^^^ entity.name.function.p
//                                                       ^^ keyword.operator.p
      foreach (x in xs) { if ($ && !$$) raise halt; else break; }
//    ^^^^^^^ keyword.control.p
//               ^^ keyword.operator.word.p
//                            ^ constant.language.p
//                                            ^^^^ constant.language.p
      receive { case eDone: { y = z to M; } }
//    ^^^^^^^ keyword.control.p
//              ^^^^ keyword.control.p
//                                  ^^ keyword.operator.word.p
    }
  }
}
machine Uses receives eReq, eDone; {
//                    ^^^^ entity.name.type.event.p
//                          ^^^^^ entity.name.type.event.p
  start state S {
    on eReq, eDone goto S with { raise eReq, (a = 1); }
//     ^^^^ entity.name.type.event.p
//           ^^^^^ entity.name.type.event.p
//                 ^^^^ keyword.control.p
//                      ^ entity.name.type.state.p
//                                     ^^^^ entity.name.type.event.p
    on null do { raise halt; announce eDone; }
//     ^^^^ constant.language.p
//                     ^^^^ constant.language.p
//                                    ^^^^^ entity.name.type.event.p
    on halt do { raise(eReq); }
//     ^^^^ constant.language.p
//                     ^^^^ entity.name.type.event.p
    entry (all: seq[Client]) {
//         ^^^ - entity.name.type.p
//              ^^^ support.type.p
//                  ^^^^^^ entity.name.type.p
      send all[next(0, 1)], eReq, 1;
//         ^^^ - entity.name.type.event.p
//             ^^^^ entity.name.function.p
//                          ^^^^ entity.name.type.event.p
      send (all as Group).first, eDone;
//          ^^^ - entity.name.type.event.p
//                 ^^^^^ entity.name.type.p
//                               ^^^^^ entity.name.type.event.p
    }
  }
}
param n: int;
//<----- storage.type.p
module Sys = union { M }, { N -> I };
//<------ storage.type.p
//     ^^^ entity.name.type.p
//           ^^^^^ keyword.other.module.p
//                   ^ entity.name.type.p
//                          ^ entity.name.type.p
//                               ^ entity.name.type.p
test param (n in [1, 2]) many [main=M]: assert Once in (union Sys, { M });
//<---- storage.type.p
//                             ^^^^ keyword.other.module.p
//                                  ^ entity.name.type.p
//                                      ^^^^^^ keyword.control.p
//                                             ^^^^ entity.name.type.p
//                                                            ^^^ entity.name.type.p
//                                                                   ^ entity.name.type.p
event eLast;
//<----- storage.type.p
//    ^^^^^ entity.name.type.event.p
