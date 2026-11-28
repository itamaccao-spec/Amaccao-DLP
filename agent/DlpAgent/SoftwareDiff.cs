namespace DlpAgent;

// Thuần: so sánh danh sách phần mềm cũ/mới để ra phần mới cài và phần đã gỡ.
public static class SoftwareDiff
{
    public static (List<string> installed, List<string> removed) Diff(
        HashSet<string> oldSet, HashSet<string> newSet)
    {
        var installed = newSet.Where(x => !oldSet.Contains(x)).ToList();
        var removed = oldSet.Where(x => !newSet.Contains(x)).ToList();
        return (installed, removed);
    }

#if DEBUG
    public static void SelfCheck()
    {
        var oldS = new HashSet<string> { "A|1", "B|1" };
        var newS = new HashSet<string> { "B|1", "C|2" };
        var (ins, rem) = Diff(oldS, newS);
        System.Diagnostics.Debug.Assert(ins.Count == 1 && ins[0] == "C|2");
        System.Diagnostics.Debug.Assert(rem.Count == 1 && rem[0] == "A|1");
    }
#endif
}
