// SYNTAX TEST "source.p" "the proof language"
pure server(): Server;
//<---- storage.type.function.p
//   ^^^^^^ entity.name.function.p
//             ^^^^^^ entity.name.type.p
init-condition server() != default(Server);
//<-------------- storage.type.proof.p
//             ^^^^^^ entity.name.function.p
//                      ^^ keyword.operator.p
//                         ^^^^^^^ support.function.p
//                                 ^^^^^^ entity.name.type.p
axiom forall (a: int) :: a == a;
//<----- storage.type.proof.p
//    ^^^^^^ keyword.other.proof.p
//                       ^ - entity.name.type.p
invariant one: forall (e: eGo, c: Client) :: inflight e && sent e && e targets c ==> c is Asking;
//<--------- storage.type.proof.p
//        ^^^ entity.name.function.invariant.p
//             ^^^^^^ keyword.other.proof.p
//                        ^^^ entity.name.type.p
//                                           ^^^^^^^^ keyword.other.proof.p
//                                                         ^^^^ keyword.other.proof.p
//                                                                     ^^^^^^^ keyword.other.proof.p
//                                                                               ^^^ keyword.operator.p
//                                                                                     ^^ keyword.operator.word.p
//                                                                                        ^^^^^^ entity.name.type.p
invariant two: exists (c: Client) :: started c;
//                                   ^^^^^^^ keyword.other.proof.p
Lemma both { invariant three: true; }
//<----- storage.type.proof.p
//    ^^^^ entity.name.function.invariant.p
//                            ^^^^ constant.language.p
Theorem all { invariant four: true; }
//<------- storage.type.proof.p
Proof Main {
//<----- storage.type.proof.p
//    ^^^^ entity.name.function.invariant.p
  prove both using one except two;
//^^^^^ keyword.other.proof.p
//           ^^^^^ keyword.other.proof.p
//                     ^^^^^^ keyword.other.proof.p
  prove default;
//      ^^^^^^^ keyword.other.p
}
fun outside(x: int) return (y: int);
  requires x > 0;
//^^^^^^^^ keyword.other.proof.p
  ensures y > old(x);
//^^^^^^^ keyword.other.proof.p
//            ^^^ support.function.p
