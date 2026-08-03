import { Flame, Trophy, Target, CheckCircle2 } from "lucide-react";

interface Challenge {
  id: string;
  title: string;
  description: string;
  type: string;
  targetValue: number;
  currentValue: number;
  createdAt: string;
}

interface Props {
  challenges: Challenge[];
}

export default function ChallengesView({ challenges }: Props) {

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">
            Challenges
          </h1>
          <p className="text-sm text-slate-400">
            Complete financial challenges and improve your money habits.
          </p>
        </div>

        <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
          <Flame className="h-5 w-5 text-amber-400"/>
        </div>
      </div>


      {/* Empty State */}
      {challenges.length === 0 && (
        <div className="border border-dashed border-slate-700 rounded-2xl p-10 text-center">
          <Trophy className="mx-auto h-10 w-10 text-slate-500 mb-3"/>

          <p className="text-slate-400 text-sm">
            No active challenges available.
          </p>
        </div>
      )}


      {/* Challenge Cards */}
      <div className="grid md:grid-cols-2 gap-5">

        {challenges.map((challenge)=>{

          const progress =
            Math.min(
              (challenge.currentValue / challenge.targetValue) * 100,
              100
            );


          return (
            <div
              key={challenge.id}
              className="bg-slate-950 border border-slate-800 rounded-3xl p-5 space-y-4"
            >

              <div className="flex justify-between items-start">

                <div>
                  <h3 className="text-white font-black">
                    {challenge.title}
                  </h3>

                  <p className="text-xs text-slate-400 mt-1">
                    {challenge.description}
                  </p>
                </div>


                <Target className="text-emerald-400 h-5 w-5"/>
              </div>



              {/* Progress */}
              <div>

                <div className="flex justify-between text-xs mb-2">
                  <span className="text-slate-400">
                    Progress
                  </span>

                  <span className="text-white font-bold">
                    {challenge.currentValue} / {challenge.targetValue}
                  </span>
                </div>


                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">

                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{
                      width:`${progress}%`
                    }}
                  />

                </div>

              </div>



              {/* Status */}
              {progress >= 100 ? (

                <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
                  <CheckCircle2 className="h-4 w-4"/>
                  Challenge Completed
                </div>

              ):(
                <div className="text-xs text-slate-500">
                  Keep going! Complete this challenge.
                </div>
              )}


            </div>
          )

        })}

      </div>

    </div>
  );
}